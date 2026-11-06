package com.c7.test.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import com.c7.test.service.GisLayerService;

@RestController
public class GisLayerController {

	private final GisLayerService gisLayerService;

	public GisLayerController(GisLayerService gisLayerService) {
		this.gisLayerService = gisLayerService;
	}

	@GetMapping(value = "/api/layers/{layerCode}/features", produces = "application/json; charset=UTF-8")
	public ResponseEntity<String> getLayerFeatures(@PathVariable("layerCode") String layerCode) {
		return ResponseEntity.ok(gisLayerService.getLayerGeoJson(layerCode));
	}
}