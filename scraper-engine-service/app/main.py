import logging
import requests
from xml.etree import ElementTree
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, HttpUrl

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("scraper-engine")

app = FastAPI(title="PATH Scraper Engine Service", version="1.0.0")

# Enable CORS for local testing/gateway
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class CustomScrapeRequest(BaseModel):
    url: str
    selector: str

def scrape_gold_source(url: str, headers: dict, result: dict):
    try:
        r = requests.get(url, headers=headers, timeout=5)
        if r.status_code != 200:
            return
        
        # Check Content-Type and structure to detect XML vs HTML
        content_type = r.headers.get("Content-Type", "").lower()
        content_stripped = r.text.strip()
        is_xml = "xml" in content_type or content_stripped.startswith("<?xml") or content_stripped.startswith("<xml")
        
        if is_xml:
            root = ElementTree.fromstring(r.content)
            for item in root.findall(".//item"):
                buy_val = item.get("buy")
                sell_val = item.get("sell")
                gold_type = (item.get("type") or item.get("name") or "").upper()
                
                if buy_val and sell_val:
                    try:
                        buy_f = float(buy_val.replace(",", ""))
                        sell_f = float(sell_val.replace(",", ""))
                        # Standardize to raw VND (e.g. 80.0 -> 80000000.0)
                        buy_clean = buy_f * 1000000 if buy_f < 1000 else buy_f
                        sell_clean = sell_f * 1000000 if sell_f < 1000 else sell_f
                        
                        if "PNJ" in gold_type:
                            result["pnj_buy"] = buy_clean
                            result["pnj_sell"] = sell_clean
                        else:
                            result["sjc_buy"] = buy_clean
                            result["sjc_sell"] = sell_clean
                    except ValueError:
                        pass
        else:
            from bs4 import BeautifulSoup
            soup = BeautifulSoup(r.text, "lxml")
            for row in soup.find_all("tr"):
                cells = [td.get_text(strip=True) for td in row.find_all("td")]
                if len(cells) >= 4:
                    def parse_price(val_str):
                        cleaned = val_str.replace(".", "").replace(",", "").strip()
                        val = float(cleaned)
                        if val < 1000:
                            val *= 1000000
                        elif val < 100000:
                            val *= 1000
                        return val

                    row_text = " ".join(cells).upper()
                    if "SJC" in row_text:
                        try:
                            result["sjc_buy"] = parse_price(cells[2])
                            result["sjc_sell"] = parse_price(cells[3])
                        except Exception:
                            pass
                    elif "PNJ" in row_text:
                        try:
                            result["pnj_buy"] = parse_price(cells[2])
                            result["pnj_sell"] = parse_price(cells[3])
                        except Exception:
                            pass
    except Exception as e:
        logger.warning(f"Failed to scrape gold source {url}: {e}")

@app.get("/api/v1/scrape/gold")
def get_gold_prices(
    sjc_url: str = "https://sjc.com.vn/xml/tygiagold.xml",
    pnj_url: str = "https://giavang.pnj.com.vn/"
):
    """
    Fetches Gold rates. Dynamically checks if the provided URLs return XML or HTML,
    and parses them dynamically without hardcoding format expectations for either.
    """
    result = {
        "sjc_buy": 80000000.0,
        "sjc_sell": 82000000.0,
        "pnj_buy": 73900000.0,
        "pnj_sell": 74900000.0
    }
    
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }

    # Scrape both sources dynamically
    scrape_gold_source(sjc_url, headers, result)
    scrape_gold_source(pnj_url, headers, result)
    
    return result

def scrape_forex_source(url: str, headers: dict, result: dict):
    try:
        r = requests.get(url, headers=headers, timeout=5)
        if r.status_code != 200:
            return
        
        content_type = r.headers.get("Content-Type", "").lower()
        content_stripped = r.text.strip()
        
        # 1. Detect JSON
        if "json" in content_type or (content_stripped.startswith("{") and content_stripped.endswith("}")):
            try:
                data = r.json()
                rates = data.get("rates", data.get("conversion_rates", data))
                
                if "VND" in rates:
                    vnd_rate = float(rates["VND"])
                    base = data.get("base_code", data.get("base", "USD")).upper()
                    if base == "USD":
                        result["usd_vnd"] = vnd_rate
                        if "EUR" in rates:
                            eur_rate = float(rates["EUR"])
                            result["usd_vnd"] = vnd_rate
                            result["eur_vnd"] = vnd_rate / eur_rate
                    elif base == "EUR":
                        result["eur_vnd"] = vnd_rate
                        if "USD" in rates:
                            usd_rate = float(rates["USD"])
                            result["usd_vnd"] = vnd_rate / usd_rate
                else:
                    for k, v in rates.items():
                        k_upper = k.upper()
                        if "USD" in k_upper and "VND" in k_upper:
                            result["usd_vnd"] = float(v)
                        elif "EUR" in k_upper and "VND" in k_upper:
                            result["eur_vnd"] = float(v)
                return
            except Exception:
                pass
                
        # 2. Detect XML vs HTML
        is_xml = "xml" in content_type or content_stripped.startswith("<?xml") or content_stripped.startswith("<xml")
        
        if is_xml:
            root = ElementTree.fromstring(r.content)
            for elem in root.iter():
                attrs = {k.upper(): v for k, v in elem.attrib.items()}
                currency_code = attrs.get("CURRENCYCODE", attrs.get("CURRENCY", attrs.get("CODE", ""))).upper()
                
                if not currency_code and elem.text:
                    text_clean = elem.text.strip().upper()
                    if text_clean in ["USD", "EUR"]:
                        currency_code = text_clean
                
                if currency_code in ["USD", "EUR"]:
                    buy_val = attrs.get("BUY", attrs.get("RATE", attrs.get("PRICE", "")))
                    if not buy_val and elem.text:
                        buy_val = elem.text.strip()
                    
                    try:
                        price = float(buy_val.replace(",", "").replace(".", "").strip())
                        # Standardize exchange rate (usually around 20000 - 30000)
                        if price >= 100:
                            if currency_code == "USD":
                                result["usd_vnd"] = price
                            else:
                                result["eur_vnd"] = price
                    except ValueError:
                        pass
        else:
            # Parse HTML
            from bs4 import BeautifulSoup
            soup = BeautifulSoup(r.text, "lxml")
            for row in soup.find_all("tr"):
                cells = [td.get_text(strip=True) for td in row.find_all("td")]
                if len(cells) >= 2:
                    row_text = " ".join(cells).upper()
                    target_currency = None
                    if "USD" in row_text:
                        target_currency = "USD"
                    elif "EUR" in row_text:
                        target_currency = "EUR"
                        
                    if target_currency:
                        for cell in cells:
                            cell_cleaned = cell.replace(".", "").replace(",", "").strip()
                            if cell_cleaned.isdigit() and len(cell_cleaned) >= 4:
                                try:
                                    price = float(cell_cleaned)
                                    if target_currency == "USD":
                                        result["usd_vnd"] = price
                                    else:
                                        result["eur_vnd"] = price
                                    break
                                except ValueError:
                                    pass
    except Exception as e:
        logger.warning(f"Failed to scrape forex source {url}: {e}")

@app.get("/api/v1/scrape/forex")
def get_forex_rates(
    forex_url: str = "https://open.er-api.com/v6/latest/USD"
):
    """
    Fetches exchange rates. Dynamically checks if the provided URL returns JSON, XML, or HTML,
    and parses it dynamically without hardcoded format expectations.
    """
    result = {
        "usd_vnd": 25000.0,
        "eur_vnd": 27200.0
    }
    
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }

    # Scrape forex source dynamically
    scrape_forex_source(forex_url, headers, result)
    
    return result

@app.post("/api/v1/scrape/custom")
def scrape_custom(payload: CustomScrapeRequest):
    """
    Scrapes a target URL. Dynamically detects if the content is XML or HTML,
    and parses it accordingly.
    """
    from bs4 import BeautifulSoup
    
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
    
    try:
        r = requests.get(payload.url, headers=headers, timeout=10)
        r.raise_for_status()
        
        # Check Content-Type and content structure to determine if XML
        content_type = r.headers.get("Content-Type", "").lower()
        content_stripped = r.text.strip()
        is_xml = "xml" in content_type or content_stripped.startswith("<?xml") or content_stripped.startswith("<xml")
        
        parser = "xml" if is_xml else "lxml"
        soup = BeautifulSoup(r.text, parser)
        
        # Select target element
        element = soup.select_one(payload.selector)
        
        if not element:
            # Fallback for XML: if CSS selection fails, try directly locating by tag name
            if is_xml:
                element = soup.find(payload.selector)
            
            if not element:
                raise HTTPException(
                    status_code=404, 
                    detail=f"Selector '{payload.selector}' did not match any element on the page."
                )
            
        clean_text = element.get_text(strip=True)
        return {
            "url": payload.url,
            "selector": payload.selector,
            "is_xml": is_xml,
            "extracted_text": clean_text,
            "attributes": element.attrs
        }
    except requests.RequestException as re:
        logger.error(f"HTTP request failed for custom scrape of URL {payload.url}: {re}")
        raise HTTPException(status_code=400, detail=f"Failed to load target URL: {str(re)}")
    except Exception as e:
        logger.error(f"Failed to parse target URL {payload.url} with selector {payload.selector}: {e}")
        raise HTTPException(status_code=500, detail=f"Internal scraping error: {str(e)}")
