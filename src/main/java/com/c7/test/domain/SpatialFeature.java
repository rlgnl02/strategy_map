package com.c7.test.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(schema = "strategy_map", name = "spatial_feature")
public class SpatialFeature {

	@Id
	@Column(name = "feature_id")
	private Long featureId;

	@Column(name = "layer_id")
	private Long layerId;

	public Long getFeatureId() {
		return featureId;
	}

	public Long getLayerId() {
		return layerId;
	}
}