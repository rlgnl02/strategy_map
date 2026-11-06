package com.c7.test.service;

import org.springframework.stereotype.Service;

import com.c7.test.repository.GisLayerRepository;

@Service
public class GisLayerService {

	private final GisLayerRepository gisLayerRepository;

	public GisLayerService(GisLayerRepository gisLayerRepository) {
		this.gisLayerRepository = gisLayerRepository;
	}

	public String getLayerGeoJson(String layerCode) {
		String geoJson = gisLayerRepository.findLayerGeoJson(layerCode);

		if (geoJson == null || geoJson.isBlank()) {
			return """
					{"type":"FeatureCollection","features":[]}
					""";
		}

		return geoJson;
	}
}