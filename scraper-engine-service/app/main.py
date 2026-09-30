import os
import logging
import requests
from urllib.parse import quote
from xml.etree import ElementTree
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, HttpUrl

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("scraper-engine")

# Cloudflare Proxy URL (configured via ENV variable CLOUDFLARE_PROXY_URL)
CLOUDFLARE_PROXY_URL = os.getenv("CLOUDFLARE_PROXY_URL", "").strip()

app = FastAPI(title="PATH Scraper Engine Service", version="1.0.0")

# Enable CORS for local testing/gateway
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/actuator/health")
def health_check():
    return {"status": "UP"}

class CustomScrapeRequest(BaseModel):
    url: str
    selector: str

def strip_accents(text: str) -> str:
    if not text:
        return ""
    import unicodedata
    # Normalize to decomposition form to separate accents
    normalized = unicodedata.normalize('NFKD', text)
    # Filter out diacritic marks (non-spacing marks)
    no_marks = "".join([c for c in normalized if not unicodedata.combining(c)])
    # Convert manually for specific Vietnamese characters that NFKD doesn't decompose (like Đ, đ)
    result = no_marks.replace("đ", "d").replace("Đ", "D")
    return result

def fetch_url(url: str, headers: dict, timeout: int = 10):
    """
    Attempts to fetch target URL directly. If blocked, returns HTML instead of JSON,
    or fails, automatically retries via Cloudflare Worker proxy if CLOUDFLARE_PROXY_URL is set.
    """
    r = None
    try:
        r = requests.get(url, headers=headers, timeout=timeout)
        text_stripped = r.text.strip()
        text_lower = text_stripped.lower()
        
        is_html_block = text_lower.startswith("<!doctype") or text_lower.startswith("<html") or any(
            b in text_lower for b in ["security filter", "just a moment", "access denied", "403 forbidden", "cloudflare", "turnstile"]
        )
        is_json_endpoint = ".ashx" in url.lower() or ".json" in url.lower() or "json" in r.headers.get("Content-Type", "").lower()
        
        # If direct fetch returned HTTP 200 AND is NOT an HTML block page masquerading on a JSON endpoint
        if r.status_code == 200 and not (is_html_block and is_json_endpoint):
            return r
    except Exception as e:
        logger.warning(f"Direct fetch for {url} failed: {e}")

    if CLOUDFLARE_PROXY_URL:
        try:
            target_encoded = quote(url, safe="")
            sep = "&" if "?" in CLOUDFLARE_PROXY_URL else "?"
            proxy_url = f"{CLOUDFLARE_PROXY_URL}{sep}url={target_encoded}"
            logger.info(f"Routing fetch via Cloudflare Proxy: {proxy_url}")
            r_proxy = requests.get(proxy_url, headers=headers, timeout=15)
            if r_proxy.status_code == 200:
                return r_proxy
        except Exception as pe:
            logger.error(f"Cloudflare proxy fetch failed for {url}: {pe}")
            
    if r is not None:
        return r
    raise requests.RequestException(f"Failed to load target URL: {url}")

def scrape_gold_source(
    url: str,
    headers: dict,
    result: dict,
    sjc_keyword: str,
    sjc_location: str,
    pnj_keyword: str,
    pnj_location: str
):
    try:
        r = fetch_url(url, headers=headers, timeout=5)
        if r.status_code != 200:
            return
        
        # Check Content-Type and structure to detect JSON vs XML vs HTML
        content_type = r.headers.get("Content-Type", "").lower()
        content_stripped = r.text.strip()
        is_json = "json" in content_type or (content_stripped.startswith("{") and content_stripped.endswith("}"))
        is_xml = not is_json and ("xml" in content_type or content_stripped.startswith("<?xml") or content_stripped.startswith("<xml"))
        
        if is_json:
            data = r.json()
            if "data" in data:
                for item in data["data"]:
                    type_name = (item.get("TypeName") or "").upper()
                    branch = (item.get("BranchName") or "").upper()
                    
                    # Match SJC dynamically by sjc_keyword and sjc_location (accent-insensitive)
                    if strip_accents(sjc_keyword).upper() in strip_accents(type_name).upper() and strip_accents(sjc_location).upper() in strip_accents(branch).upper():
                        buy_val = item.get("BuyValue")
                        sell_val = item.get("SellValue")
                        if buy_val and sell_val:
                            result["sjc_buy"] = buy_val
                            result["sjc_sell"] = sell_val
                            
                    # Match PNJ dynamically by pnj_keyword and pnj_location (accent-insensitive)
                    if strip_accents(pnj_keyword).upper() in strip_accents(type_name).upper() and strip_accents(pnj_location).upper() in strip_accents(branch).upper():
                        buy_val = item.get("BuyValue")
                        sell_val = item.get("SellValue")
                        if buy_val and sell_val:
                            result["pnj_buy"] = buy_val
                            result["pnj_sell"] = sell_val
            return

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
                        
                        if strip_accents(pnj_keyword).upper() in strip_accents(gold_type).upper():
                            result["pnj_buy"] = buy_clean
                            result["pnj_sell"] = sell_clean
                        elif strip_accents(sjc_keyword).upper() in strip_accents(gold_type).upper():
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
                    if strip_accents(sjc_keyword).upper() in strip_accents(row_text).upper():
                        try:
                            result["sjc_buy"] = parse_price(cells[2])
                            result["sjc_sell"] = parse_price(cells[3])
                        except Exception:
                            pass
                    elif strip_accents(pnj_keyword).upper() in strip_accents(row_text).upper():
                        try:
                            result["pnj_buy"] = parse_price(cells[2])
                            result["pnj_sell"] = parse_price(cells[3])
                        except Exception:
                            pass
    except Exception as e:
        logger.warning(f"Failed to scrape gold source {url}: {e}")

@app.get("/api/v1/scrape/gold")
def get_gold_prices(
    sjc_url: str,
    pnj_url: str,
    sjc_keyword: str,
    sjc_location: str,
    pnj_keyword: str,
    pnj_location: str
):
    """
    Fetches Gold rates dynamically using the provided URLs, keywords, and locations.
    """
    result = {
        "sjc_buy": 0.0,
        "sjc_sell": 0.0,
        "pnj_buy": 0.0,
        "pnj_sell": 0.0
    }
    
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }

    # Scrape both sources dynamically using input keywords and locations
    scrape_gold_source(
        sjc_url,
        headers,
        result,
        sjc_keyword=sjc_keyword,
        sjc_location=sjc_location,
        pnj_keyword=pnj_keyword,
        pnj_location=pnj_location
    )
    scrape_gold_source(
        pnj_url,
        headers,
        result,
        sjc_keyword=sjc_keyword,
        sjc_location=sjc_location,
        pnj_keyword=pnj_keyword,
        pnj_location=pnj_location
    )
    
    return result

def scrape_forex_source(url: str, headers: dict, result: dict):
    try:
        r = fetch_url(url, headers=headers, timeout=5)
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
    forex_url: str
):
    """
    Fetches exchange rates dynamically using the provided URL.
    """
    result = {
        "usd_vnd": 0.0,
        "eur_vnd": 0.0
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
    Scrapes a target URL. Dynamically detects if the content is JSON, XML or HTML,
    and parses it accordingly (by keyword for JSON, or CSS Selector for XML/HTML).
    """
    from bs4 import BeautifulSoup
    
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
    
    try:
        r = fetch_url(payload.url, headers=headers, timeout=10)
        r.raise_for_status()
        
        # Check Content-Type and content structure to determine if XML/JSON/HTML
        content_type = r.headers.get("Content-Type", "").lower()
        content_stripped = r.text.strip()
        is_json = "json" in content_type or (content_stripped.startswith("{") and content_stripped.endswith("}"))
        is_xml = not is_json and ("xml" in content_type or content_stripped.startswith("<?xml") or content_stripped.startswith("<xml"))
        
        if is_json:
            # Split selector into keyword and optional location (e.g. "Vàng SJC 1L::Hồ Chí Minh")
            parts = payload.selector.split("::")
            keyword = parts[0].strip()
            location = parts[1].strip() if len(parts) > 1 else None

            def search_json_keyword(obj, keyword, location):
                if isinstance(obj, dict):
                    matches = False
                    for k, v in obj.items():
                        if isinstance(v, str) and strip_accents(keyword).upper() in strip_accents(v).upper():
                            matches = True
                            break
                    if matches and location:
                        loc_matched = False
                        for k, v in obj.items():
                            if isinstance(v, str) and strip_accents(location).upper() in strip_accents(v).upper():
                                loc_matched = True
                                break
                        if not loc_matched:
                            matches = False
                    
                    if matches:
                        # Check price fields first
                        for price_key in ["BuyValue", "buy", "rate", "value", "price", "SellValue", "sell"]:
                            if price_key in obj:
                                val = obj[price_key]
                                if isinstance(val, (int, float)):
                                    return float(val)
                                if isinstance(val, str):
                                    try:
                                        cleaned = val.replace(",", "").replace(".", "").strip()
                                        return float(cleaned)
                                    except ValueError:
                                        pass
                        # Fallback to any numeric field
                        for k, v in obj.items():
                            if isinstance(v, (int, float)) and not isinstance(v, bool):
                                return float(v)
                            if isinstance(v, str):
                                try:
                                    cleaned = v.replace(",", "").replace(".", "").strip()
                                    return float(cleaned)
                                except ValueError:
                                    pass
                    # Recurse children
                    for k, v in obj.items():
                        res = search_json_keyword(v, keyword, location)
                        if res is not None:
                            return res
                elif isinstance(obj, list):
                    for item in obj:
                        res = search_json_keyword(item, keyword, location)
                        if res is not None:
                            return res
                return None

            data = r.json()
            price_found = search_json_keyword(data, keyword, location)
            if price_found is None:
                raise HTTPException(
                    status_code=404,
                    detail=f"Từ khóa '{keyword}' và chi nhánh '{location or 'Bất kỳ'}' không tìm thấy sản phẩm có giá trị số phù hợp trong JSON."
                )
            
            return {
                "url": payload.url,
                "selector": payload.selector,
                "is_json": True,
                "extracted_text": str(price_found),
                "attributes": {}
            }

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
    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Failed to parse target URL {payload.url} with selector {payload.selector}: {e}")
        raise HTTPException(status_code=500, detail=f"Internal scraping error: {str(e)}")
