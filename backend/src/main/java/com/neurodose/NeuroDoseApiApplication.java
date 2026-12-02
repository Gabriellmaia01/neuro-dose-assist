package com.neurodose;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class NeuroDoseApiApplication {

    public static void main(String[] args) {
        SpringApplication.run(NeuroDoseApiApplication.class, args);
    }
}
