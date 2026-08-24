package com.path.gateway.config;

import io.netty.resolver.dns.DnsAddressResolverGroup;
import io.netty.resolver.dns.SequentialDnsServerAddressStreamProvider;
import org.springframework.cloud.gateway.config.HttpClientCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.net.InetSocketAddress;

@Configuration
public class NettyConfig {

    @Bean
    public HttpClientCustomizer dnsCustomizer() {
        return httpClient -> httpClient.resolver(spec -> 
            spec.dnsAddressResolverGroupProvider(builder -> {
                builder.nameServerProvider(new SequentialDnsServerAddressStreamProvider(
                    new InetSocketAddress("1.1.1.1", 53),
                    new InetSocketAddress("8.8.8.8", 53)
                ));
                return new DnsAddressResolverGroup(builder);
            })
        );
    }
}
