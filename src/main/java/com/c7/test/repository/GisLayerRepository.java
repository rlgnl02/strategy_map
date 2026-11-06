package com.c7.test.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.c7.test.domain.SpatialFeature;

public interface GisLayerRepository extends JpaRepository<SpatialFeature, Long> {

	@Query(value = """
			SELECT jsonb_build_object(
			  'type', 'FeatureCollection',
			  'features', COALESCE(jsonb_agg(
			    jsonb_build_object(
			      'type', 'Feature',
			      'properties', sf.properties || jsonb_build_object(
			        'feature_id', sf.feature_id,
			        'layerCode', lc.layer_code,
			        'layerName', lc.layer_name
			      ),
			      'geometry', ST_AsGeoJSON(sf.geom_4326)::jsonb
			    )
			  ), '[]'::jsonb)
			)::text
			FROM strategy_map.spatial_feature sf
			JOIN strategy_map.layer_catalog lc
			  ON lc.layer_id = sf.layer_id
			WHERE lc.layer_code = :layerCode
			""", nativeQuery = true)
	String findLayerGeoJson(@Param("layerCode") String layerCode);
}