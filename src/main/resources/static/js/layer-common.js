/**
 * 공통 레이어 관리 JS
 *
 * - layer-territory.js, layer-admin.js, layer-activity.js에서 정의한 레이어 설정을 등록한다.
 * - 왼쪽 레이어 목록 패널을 생성하고 체크박스 이벤트를 처리한다.
 * - KHOA WFS 레이어와 GeoJSON/PostGIS API 레이어를 지도에 올린다.
 * - 레이어 스타일, 피처 선택, 속성 팝업을 공통으로 처리한다.
 */

var khoaLayers = {};
var selectControl = null;
var selectControlLayerSignature = "";
var currentPopup = null;
var currentPopupFeature = null;
var currentStrategyMapFeature = null;
var strategyMapClickHandlerRegistered = false;

var layerConfigMap = {};
var layerGroups = [];

var DEFAULT_OPEN_GROUPS = ["해양영토", "조사구역"];


var layerCheckedState = {};
var layerFeatureCounts = {};
var layerCategoryCounts = {};
var FIELD_NAME_MAP = {};

/* OpenLayers 2 기본 심볼에 없는 다이아몬드 도형을 부이 표출용으로 등록한다. */
if (
  OpenLayers.Renderer &&
  OpenLayers.Renderer.symbol &&
  !OpenLayers.Renderer.symbol.diamond
) {
  OpenLayers.Renderer.symbol.diamond = [
    5, 0,
    10, 5,
    5, 10,
    0, 5,
    5, 0
  ];
}

/**
 * 대분류 그룹이 최초에 펼쳐져야 하는지 확인한다.
 */
function isDefaultOpenGroup(groupName) {
  return DEFAULT_OPEN_GROUPS.indexOf(groupName) >= 0;
}

/**
 * 초기 펼침 여부에 따라 display style 문자열을 반환한다.
 */
function getInitialDisplayStyle(isOpen) {
  return isOpen ? "" : " style='display:none;'";
}
/**
 * field-map-*.js에서 정의한 속성 필드명 한글 매핑 정보를 등록한다.
 */
function registerFieldNameMap(fieldMap) {
  Object.keys(fieldMap).forEach(function (key) {
    FIELD_NAME_MAP[key] = fieldMap[key];
  });
}

/**
 * 레이어 설정 배열을 공통 레이어 설정 객체에 등록한다.
 */
function registerLayerConfigs(configs) {
  configs.forEach(function (config) {
    layerConfigMap[config.name] = MapStyleRules.resolveConfig(config);

    if (layerGroups.indexOf(config.group) < 0) {
      layerGroups.push(config.group);
    }
  });
}

/**
 * 레이어 설정의 checked 값을 기준으로 체크 상태를 초기화한다.
 */
function initializeLayerCheckedState() {
  Object.keys(layerConfigMap).forEach(function (layerName) {
    if (!layerCheckedState.hasOwnProperty(layerName)) {
      layerCheckedState[layerName] = layerConfigMap[layerName].checked === true;
    }
  });
}

/**
 * 현재 레이어가 체크 상태인지 확인한다.
 */
function isLayerCurrentlyChecked(config) {
  return layerCheckedState[config.name] === true;
}

/**
 * 왼쪽 레이어 패널을 생성하고 이벤트를 연결한다.
 */
function initLayerPanel() {
  initializeLayerCheckedState();
  renderLayerPanel();
  bindLayerPanelEvents();
  registerStrategyMapClickHandler();
  loadDefaultCheckedLayers();
}

/**
 * 전략도면 Zone 레이어는 일반 SelectFeature에서 제외하고 지도 클릭으로만 처리한다.
 * 이렇게 해야 Zone 경계선 위에서 시작한 드래그도 지도 이동으로 동작한다.
 */
function registerStrategyMapClickHandler() {
  if (strategyMapClickHandlerRegistered || !baseMap) return;

  baseMap.events.register("click", baseMap, handleStrategyMapClick);
  strategyMapClickHandlerRegistered = true;
}

/**
 * 드래그가 아닌 실제 지도 클릭 시 Zone 경계선의 전략도면 이미지를 표시한다.
 */
function handleStrategyMapClick(event) {
  var configNames = Object.keys(layerConfigMap).filter(function (name) {
    return Boolean(layerConfigMap[name].previewImage);
  }).sort(function (a, b) {
    var configA = layerConfigMap[a];
    var configB = layerConfigMap[b];
    var scaleA = configA.previewScaleDenominator || 0;
    var scaleB = configB.previewScaleDenominator || 0;

    // 동일 위치에서 여러 전략도면 경계가 겹치면
    // 더 넓은 범위를 나타내는 소축척 도면을 우선한다.
    if (scaleA !== scaleB) {
      return scaleB - scaleA;
    }

    var layerA = khoaLayers[a];
    var layerB = khoaLayers[b];
    var indexA = layerA ? baseMap.getLayerIndex(layerA) : -1;
    var indexB = layerB ? baseMap.getLayerIndex(layerB) : -1;

    return indexB - indexA;
  });

  for (var i = 0; i < configNames.length; i++) {
    var config = layerConfigMap[configNames[i]];

    var layer = khoaLayers[config.name];

    if (
      !layer ||
      !layer.getVisibility() ||
      layer.isHelperLayer ||
      !layer.getFeatureFromEvent
    ) {
      continue;
    }

    var feature = findFeatureAtMapEvent(layer, event);

    if (!feature) continue;

    if (!isStrategyBoundaryClick(feature, event)) continue;

    openStrategyMapPreview(config, feature);
    return true;
  }

  return true;
}

/**
 * 렌더러의 피처 판정 결과를 우선 사용하고, 선처럼 클릭 판정이 좁은 경우
 * 현재 해상도의 8px 범위 안에 있는 geometry를 추가로 찾는다.
 */
function findFeatureAtMapEvent(layer, event) {
  if (!layer || !event || !event.xy) return null;

  if (layer.getFeatureFromEvent) {
    var renderedFeature = layer.getFeatureFromEvent(event);

    if (renderedFeature) return renderedFeature;
  }

  var lonLat = baseMap.getLonLatFromPixel(event.xy);

  if (!lonLat) return null;

  var clickPoint = new OpenLayers.Geometry.Point(lonLat.lon, lonLat.lat);
  var tolerance = baseMap.getResolution() * 8;
  var features = layer.features || [];
  var matchedFeature = null;

  for (var i = features.length - 1; i >= 0; i--) {
    var geometry = features[i].geometry;

    if (!geometry) continue;

    if (geometry.intersects && geometry.intersects(clickPoint)) {
      matchedFeature = features[i];
      break;
    }

    var distance = geometry.distanceTo(clickPoint, { edge: true });

    if (typeof distance === "number" && distance <= tolerance) {
      matchedFeature = features[i];
      break;
    }
  }

  clickPoint.destroy();
  return matchedFeature;
}

/**
 * 클릭 지점이 Zone 폴리곤의 경계선 근처인지 확인한다.
 * 폴리곤 내부 클릭은 지도 줌/이동에 사용하고 경계선 클릭만 이미지 조회에 사용한다.
 */
function isStrategyBoundaryClick(feature, event) {
  if (!feature || !feature.geometry || !event || !event.xy || !baseMap) {
    return false;
  }

  var lonLat = baseMap.getLonLatFromPixel(event.xy);

  if (!lonLat) return false;

  var clickPoint = new OpenLayers.Geometry.Point(lonLat.lon, lonLat.lat);
  var distance = feature.geometry.distanceTo(clickPoint, { edge: true });
  var tolerance = baseMap.getResolution() * 8;

  clickPoint.destroy();

  return typeof distance === "number" && distance <= tolerance;
}
/**
 * 등록된 레이어 설정을 기준으로 왼쪽 레이어 목록 HTML을 생성한다.
 */
/**
 * 등록된 레이어 설정을 기준으로 왼쪽 레이어 목록 HTML을 생성한다.
 */
function renderLayerPanel() {
  var panel = document.getElementById("layerPanel");
  if (!panel) return;

  var html = ""
    + "<div class='layer-panel-title'>"
    + "<span>레이어 목록</span>"
    + "</div>";

  layerGroups.forEach(function (groupName, groupIndex) {
    var groupId = "layerGroup_" + groupIndex;
    var isGroupOpen = isDefaultOpenGroup(groupName);
    var collapseNestedGroups = groupName === "행정정보";
    var groupBodyHtml = "";

    var subGroups = getUniqueGroups(groupName, "subGroup");

    subGroups.forEach(function (subGroupName, subIndex) {
      var hasSubGroup = subGroupName !== "_NO_SUB_GROUP_";
      var subGroupId = groupId + "_sub_" + subIndex;
      var subGroupBodyHtml = "";

      var middleGroups = getUniqueMiddleGroups(groupName, subGroupName);

      middleGroups.forEach(function (middleGroupName, middleIndex) {
        var hasMiddleGroup = middleGroupName !== "_NO_MIDDLE_GROUP_";
        var middleGroupId = subGroupId + "_mid_" + middleIndex;

        var layerItemsHtml = renderLayerItems(
          groupName,
          subGroupName,
          middleGroupName
        );

        if (!layerItemsHtml) return;

        if (hasMiddleGroup) {
          subGroupBodyHtml += ""
            + "<div class='layer-middle-group'>"
            + "<div class='layer-middle-group-title' onclick='toggleLayerGroup(\"" + middleGroupId + "\")'>"
            + "<span>▾</span> " + safe(middleGroupName)
            + "</div>"
            + "<div id='" + middleGroupId + "' class='layer-middle-group-body'"
            + getInitialDisplayStyle(!collapseNestedGroups)
            + ">"
            + layerItemsHtml
            + "</div></div>";
        } else {
          subGroupBodyHtml += layerItemsHtml;
        }
      });

      if (!subGroupBodyHtml) return;

      if (hasSubGroup) {
        groupBodyHtml += ""
          + "<div class='layer-sub-group'>"
          + "<div class='layer-sub-group-title' onclick='toggleLayerGroup(\"" + subGroupId + "\")'>"
          + "<span>▾</span> " + safe(subGroupName)
          + "</div>"
          + "<div id='" + subGroupId + "' class='layer-sub-group-body'"
          + getInitialDisplayStyle(!collapseNestedGroups)
          + ">"
          + subGroupBodyHtml
          + "</div></div>";
      } else {
        groupBodyHtml += subGroupBodyHtml;
      }
    });

    if (!groupBodyHtml) return;

    html += ""
      + "<div class='layer-group'>"
      + "<div class='layer-group-title' onclick='toggleLayerGroup(\"" + groupId + "\")'>"
      + "<span>▾</span> " + safe(groupName)
      + "</div>"
      + "<div id='" + groupId + "' class='layer-group-body'"
      + getInitialDisplayStyle(isGroupOpen)
      + ">"
      + groupBodyHtml
      + "</div></div>";
  });

  panel.innerHTML = html;
}

/**
 * 개별 레이어 체크박스 항목을 생성한다.
 */
/**
 * 개별 레이어 체크박스 항목을 생성한다.
 */
function renderLayerItems(groupName, subGroupName, middleGroupName) {
  var html = "";

  Object.keys(layerConfigMap).forEach(function (layerName) {
    var config = layerConfigMap[layerName];

    if (config.group !== groupName) return;
    if ((config.subGroup || "_NO_SUB_GROUP_") !== subGroupName) return;
    if ((config.middleGroup || "_NO_MIDDLE_GROUP_") !== middleGroupName) return;

    var isChecked = isLayerCurrentlyChecked(config);


    var legendClass = "layer-color";

    if (config.pointShape) {
      legendClass += " layer-color-point layer-color-" + config.pointShape;
    } else if (config.strokeDashstyle && config.strokeDashstyle !== "solid") {
      legendClass += " layer-color-dash";
    }

    var hatchLegendStyle = config.hatchColor
      ? "background-color:" + safe(config.color || "transparent") + ";background-image:" +
        "repeating-linear-gradient(135deg,transparent 0,transparent 5px," +
        safe(config.hatchColor) + " 5px," + safe(config.hatchColor) + " 7px);" +
        "border:1px solid " + safe(config.strokeColor || config.hatchColor) + ";"
      : "background:" + safe(config.color || "#ff0000") + ";color:" +
        safe(config.color || "#ff0000") + ";";

    var legendHtml = config.externalGraphic
      ? "<img src='" + safe(config.externalGraphic) + "' alt='' "
        + "style='width:14px;height:14px;flex-shrink:0;object-fit:contain'>"
      : "<span class='" + legendClass + "' style='" + hatchLegendStyle + "'></span>";

    var countText = "";

    if (layerFeatureCounts[config.name] !== undefined) {
      countText = " (" + layerFeatureCounts[config.name] + ")";
    }

    html += ""
      + "<label class='layer-item' id='layerItem_" + safe(config.name) + "'>"
      + "<input type='checkbox' class='layer-checkbox' data-layer='" + safe(config.name) + "' "
      + (isChecked ? "checked" : "")
      + ">"
      + legendHtml
      + "<span class='layer-title-text'>" + safe(config.title) + "</span>"
      + "<span class='layer-count' id='layerCount_" + safe(config.name) + "'>"
      + countText
      + "</span>"
      + "</label>"
      + renderLayerCategoryLegend(config);
  });

  return html;
}

/** 속성 규칙이 있는 레이어의 하위 범례를 만든다. */
function renderLayerCategoryLegend(config) {
  var categories = config.legendCategories || [];
  if (!categories.length) return "";
  var counts = layerCategoryCounts[config.name] || {};
  var html = "<div class='layer-rule-list'>";

  categories.forEach(function (category) {
    html += "<div class='layer-rule-item'>"
      + "<span class='layer-rule-symbol' style='background:" + safe(category.fillColor)
      + ";border-color:" + safe(category.strokeColor) + ";'></span>"
      + "<span class='layer-rule-label'>" + safe(category.label) + "</span>"
      + "<span class='layer-count' id='layerCategoryCount_" + safe(config.name) + "_"
      + safe(category.key) + "'> (" + (counts[category.key] || 0) + ")</span>"
      + "</div>";
  });

  return html + "</div>";
}
/**
 * 대분류 그룹 안에서 subGroup 목록을 중복 없이 추출한다.
 */
function getUniqueGroups(groupName, keyName) {
  var result = [];

  Object.keys(layerConfigMap).forEach(function (layerName) {
    var config = layerConfigMap[layerName];
    if (config.group !== groupName) return;

    var value = config[keyName] || "_NO_SUB_GROUP_";
    if (result.indexOf(value) < 0) result.push(value);
  });

  return result;
}

/**
 * 대분류/subGroup 안에서 middleGroup 목록을 중복 없이 추출한다.
 */
function getUniqueMiddleGroups(groupName, subGroupName) {
  var result = [];

  Object.keys(layerConfigMap).forEach(function (layerName) {
    var config = layerConfigMap[layerName];

    if (config.group !== groupName) return;
    if ((config.subGroup || "_NO_SUB_GROUP_") !== subGroupName) return;

    var value = config.middleGroup || "_NO_MIDDLE_GROUP_";
    if (result.indexOf(value) < 0) result.push(value);
  });

  return result;
}

/**
 * 레이어 그룹 접기/펼치기를 처리한다.
 */
function toggleLayerGroup(groupId) {
  var body = document.getElementById(groupId);
  if (!body) return;

  body.style.display = body.style.display === "none" ? "block" : "none";
}

/**
 * 레이어 체크박스 변경 이벤트를 연결한다.
 */
/**
 * 레이어 패널 이벤트를 위임 방식으로 연결한다.
 */
function bindLayerPanelEvents() {
  var panel = document.getElementById("layerPanel");
  if (!panel) return;

  panel.onchange = function (event) {
    var target = event.target;


    if (!target.classList.contains("layer-checkbox")) return;

    var layerName = target.getAttribute("data-layer");
    layerCheckedState[layerName] = target.checked;

    if (target.checked) {
      showKhoaLayer(layerName);
    } else {
      hideKhoaLayer(layerName);
    }

  };
}

/**
 * checked:true로 설정된 레이어를 최초 로딩 때 순차적으로 켠다.
 */
function loadDefaultCheckedLayers() {
  var checkboxes = Array.prototype.slice.call(
    document.querySelectorAll(".layer-checkbox:checked")
  );

  checkboxes.forEach(function (checkbox, index) {
    setTimeout(function () {
      showKhoaLayer(checkbox.getAttribute("data-layer"));
    }, index * 120);
  });
}

/**
 * 레이어를 최상단으로 올린다.
 */
function bringLayerToFront(layer) {
  if (!baseMap || !layer) return;

  baseMap.setLayerIndex(layer, baseMap.layers.length - 1);
}

/**
 * 기존 벡터 레이어를 다시 표시하고 렌더러까지 갱신한다.
 *
 * OpenLayers 2의 SVG 렌더러는 display:none 상태에서 다시 표시될 때
 * 기존 도형을 자동으로 다시 그리지 않는 경우가 있다. 특히 NLL처럼
 * MultiLineString을 SVG로 그리는 레이어가 체크 해제 후 사라지는 현상을
 * 막기 위해 가시성 변경 직후와 DOM 반영 직후에 각각 다시 그린다.
 */
function activateVectorLayer(layer) {
  if (!layer) return;

  layer.setVisibility(true);
  bringLayerToFront(layer);

  if (typeof layer.redraw === "function") {
    layer.redraw(true);
  }

  setTimeout(function () {
    if (!layer.map || !layer.getVisibility()) return;
    if (typeof layer.redraw === "function") layer.redraw(true);
  }, 0);
}

/** 세부점처럼 다른 의미 심볼 아래에 유지해야 하는 레이어의 순서를 복원한다. */
function keepLayerBelowConfiguredTarget(config) {
  if (!config || !config.keepBelowLayer) return;
  var target = khoaLayers[config.keepBelowLayer];
  if (target && target.getVisibility()) bringLayerToFront(target);
}

/**
 * 레이어를 켠다.
 */
function showKhoaLayer(layerName) {
  if (layerName === "AIS_TRACK" && typeof AisTrackQuery !== "undefined") {
    return AisTrackQuery.showKhoaTracks();
  }
  var config = layerConfigMap[layerName];
  var layer = khoaLayers[layerName];

  if (layer) {
    activateVectorLayer(layer);
    keepLayerBelowConfiguredTarget(config);
    refreshSelectControl();
    return;
  }

  if (!config) {
    console.warn("레이어 설정 없음:", layerName);
    return;
  }

  if (config.type === "geojson") {
    addGeoJsonLayer(config);
  } else {
    addKhoaWfsLayer(config);
  }
}

/**
 * 레이어를 끄고 현재 팝업을 닫는다.
 */
function hideKhoaLayer(layerName) {
  var layer = khoaLayers[layerName];

  if (!layer) return;

  layer.setVisibility(false);
  if (layerName === "AIS_TRACK" && typeof AisTrackQuery !== "undefined") AisTrackQuery.syncVisibility("khoa");

  closeCurrentPopup();
  refreshSelectControl();
}

/**
 * KHOA WFS API를 통해 XML/GML 레이어를 불러와 지도에 추가한다.
 */
function addKhoaWfsLayer(config) {
  var layerTitle = config.title;
  var layerName = config.name;
  var sourceLayerName = config.sourceName || layerName;
  var color = config.color || "#ff0000";

  if (khoaLayers[layerName]) {
    activateVectorLayer(khoaLayers[layerName]);
    refreshSelectControl();
    return;
  }

  var url = "/api/khoa/wfs?layer=" + encodeURIComponent(sourceLayerName);

  fetch(url)
    .then(function (response) {
      if (!response.ok) {
        throw new Error("WFS 요청 실패: " + response.status);
      }

      return response.text();
    })
    .then(function (xmlText) {
      var xmlDoc = new DOMParser().parseFromString(xmlText, "text/xml");
      var featureNodes = getFeatureNodes(xmlDoc, sourceLayerName);
      featureNodes = filterFeatureNodes(featureNodes, config);
      var vectorLayer = createVectorLayer(layerTitle, color, config);
      var features = parseFeatures(featureNodes, layerName, layerTitle);

      if (features.length > 0) {
        vectorLayer.addFeatures(features);
      }

      baseMap.addLayer(vectorLayer);
      khoaLayers[layerName] = vectorLayer;
      activateVectorLayer(vectorLayer);
      keepLayerBelowConfiguredTarget(config);

      refreshSelectControl();

      var bounds = vectorLayer.getDataExtent();

      if (bounds && config.zoomTo !== false) {
        baseMap.zoomToExtent(bounds);
      }

      updateLayerCount(layerName, features.length);

      console.log(layerTitle + " 추가 완료:", features.length);
    })
    .catch(function (error) {
      console.error(layerTitle + " WFS 로딩 오류:", error);
      alert(layerTitle + " WFS 데이터를 불러오지 못했습니다.");
    });
}

/**
 * 통합 WFS 레이어를 설정된 속성값으로 필터링한다.
 */
function filterFeatureNodes(featureNodes, config) {
  if (!config.filterField) return featureNodes;

  var filteredNodes = [];
  var expectedValue = String(config.filterValue || "").trim();

  for (var i = 0; i < featureNodes.length; i++) {
    var children = featureNodes[i].childNodes;

    for (var j = 0; j < children.length; j++) {
      var node = children[j];
      if (node.nodeType !== 1) continue;

      var fieldName = node.localName || node.nodeName;
      var fieldValue = (node.textContent || "").trim();

      if (fieldName === config.filterField && fieldValue === expectedValue) {
        filteredNodes.push(featureNodes[i]);
        break;
      }
    }
  }

  return filteredNodes;
}

/**
 * GeoJSON 또는 Spring API GeoJSON 레이어를 불러와 지도에 추가한다.
 */
function addGeoJsonLayer(config) {
  var layerTitle = config.title;
  var layerName = config.name;
  var color = config.color || "#00BCD4";

  if (khoaLayers[layerName]) {
    activateVectorLayer(khoaLayers[layerName]);
    refreshSelectControl();
    return;
  }

  fetch(config.url)
    .then(function (response) {
      if (!response.ok) {
        throw new Error("GeoJSON 요청 실패: " + response.status);
      }

      return response.json();
    })
    .then(function (geojsonData) {
      var vectorLayer = createVectorLayer(layerTitle, color, config);

      var geojsonFormat = new OpenLayers.Format.GeoJSON({
        externalProjection: new OpenLayers.Projection("EPSG:4326"),
        internalProjection: baseMap.getProjectionObject()
      });

      var features = geojsonFormat.read(geojsonData);

      if (typeof config.featureFilter === "function") {
        features = (features || []).filter(config.featureFilter);
      }

      if (config.buildAisLatestPositions && typeof AisTrackQuery !== "undefined") {
        AisTrackQuery.remember("khoa", features);
      }

      if (config.buildAisTracks) {
        features = buildAisTrackFeatures(features, config);
      } else if (config.buildAisLatestPositions) {
        features = buildAisLatestPositionFeatures(features, config);
      }

      if (features && features.length > 0) {
        vectorLayer.addFeatures(features);
      }

      updateLayerCategoryCounts(layerName, features || []);

      baseMap.addLayer(vectorLayer);
      khoaLayers[layerName] = vectorLayer;
      activateVectorLayer(vectorLayer);

      refreshSelectControl();

      var bounds = vectorLayer.getDataExtent();

      if (bounds && config.zoomTo !== false) {
        baseMap.zoomToExtent(bounds);
      }

      updateLayerCount(layerName, features ? features.length : 0);

      console.log(
        layerTitle + " GeoJSON 추가 완료:",
        features ? features.length : 0
      );
    })
    .catch(function (error) {
      console.error(layerTitle + " GeoJSON 로딩 오류:", error);
      alert(layerTitle + " GeoJSON 레이어를 불러오지 못했습니다.");
    });
}

/** 같은 날짜라도 이 시간보다 수신 공백이 크면 서로 다른 항적 구간으로 분리한다. */
var AIS_TRACK_MAX_GAP_MS = 6 * 60 * 60 * 1000;

/**
 * AIS 포인트를 MMSI와 수신일자별로 묶고 수신시각 순으로 정렬해
 * 일자별 LineString 항적을 생성한다.
 * 잘못된 위치/시각, 동일 시각 중복 자료와 긴 수신 공백은 선 연결에서 제외한다.
 */
function buildAisTrackFeatures(pointFeatures, config) {
  var groups = {};
  var sourceFeatures = pointFeatures || [];

  if (!Array.isArray(sourceFeatures)) {
    sourceFeatures = [sourceFeatures];
  }

  sourceFeatures.forEach(function (feature) {
    var attrs = feature.attributes || {};
    var mmsi = String(attrs.mmsi || "").trim();
    var recvTime = String(attrs.recv_time || "").trim();
    var trackDate = recvTime.substring(0, 10);
    var timeValue = aisReceivedTimeValue(recvTime);
    var geometry = feature.geometry;

    if (!/^\d{9}$/.test(mmsi) || !isFinite(timeValue) || !geometry ||
        geometry.CLASS_NAME !== "OpenLayers.Geometry.Point" ||
        !isFinite(geometry.x) || !isFinite(geometry.y)) return;

    var groupKey = mmsi + "|" + trackDate;

    if (!groups[groupKey]) {
      groups[groupKey] = {
        mmsi: mmsi,
        vesselName: attrs.vessel_name || "",
        trackDate: trackDate,
        items: []
      };
    }

    groups[groupKey].items.push({
      recvTime: recvTime,
      timeValue: timeValue,
      orderValue: Number(attrs.fid != null ? attrs.fid : attrs.feature_id),
      sog: Number(attrs.sog),
      heading: attrs.heading,
      geometry: geometry
    });
  });

  var trackFeatures = [];

  Object.keys(groups).sort().forEach(function (groupKey) {
    var group = groups[groupKey];

    group.items.sort(function (a, b) {
      return a.timeValue - b.timeValue ||
        (isFinite(a.orderValue) ? a.orderValue : Number.MAX_SAFE_INTEGER) -
        (isFinite(b.orderValue) ? b.orderValue : Number.MAX_SAFE_INTEGER) ||
        a.geometry.x - b.geometry.x || a.geometry.y - b.geometry.y;
    });

    // 동일 선박·동일 수신시각은 한 점만 사용해 0초 순간이동 선을 방지한다.
    var uniqueItems = group.items.filter(function (item, index, items) {
      return index === 0 || item.timeValue !== items[index - 1].timeValue;
    });

    var segments = [];
    var current = [];
    uniqueItems.forEach(function (item) {
      var previous = current.length ? current[current.length - 1] : null;
      if (previous && item.timeValue - previous.timeValue > AIS_TRACK_MAX_GAP_MS) {
        if (current.length >= 2) segments.push(current);
        current = [];
      }
      current.push(item);
    });
    if (current.length >= 2) segments.push(current);

    segments.forEach(function (segment, segmentIndex) {
      var points = segment.map(function (item) { return item.geometry.clone(); });
      var sogValues = segment.map(function (item) { return item.sog; })
        .filter(function (value) { return isFinite(value); });

      var avgSog = null;

      if (sogValues.length > 0) {
        var sogTotal = sogValues.reduce(function (sum, value) { return sum + value; }, 0);
        avgSog = Math.round((sogTotal / sogValues.length) * 10) / 10;
      }

      trackFeatures.push(new OpenLayers.Feature.Vector(
        new OpenLayers.Geometry.LineString(points),
        {
          layerTitle: config.title,
          layerName: config.title,
          layerCode: config.name,
          mmsi: group.mmsi,
          vessel_name: group.vesselName,
          track_date: group.trackDate,
          segment_no: segmentIndex + 1,
          start_time: segment[0].recvTime,
          end_time: segment[segment.length - 1].recvTime,
          start_heading: segment[0].heading,
          end_heading: segment[segment.length - 1].heading,
          point_count: points.length,
          avg_sog: avgSog
        }
      ));
    });
  });

  return trackFeatures;
}

/**
 * API 수신시각 비교값. 시간대가 없는 DB 시각은 동일 시간대의 값으로 비교한다.
 * 명시된 ISO 시간대는 반영하며 잘못된 날짜를 자동 보정하지 않는다.
 */
function aisReceivedTimeValue(value) {
  if (typeof value !== "string") return NaN;
  var match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})?$/.exec(value.trim());
  if (!match) return NaN;
  var parts = match.slice(1, 7).map(Number);
  var date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], parts[3], parts[4], parts[5]));
  if (date.getUTCFullYear() !== parts[0] || date.getUTCMonth() !== parts[1] - 1 ||
      date.getUTCDate() !== parts[2] || date.getUTCHours() !== parts[3] ||
      date.getUTCMinutes() !== parts[4] || date.getUTCSeconds() !== parts[5]) return NaN;
  return Date.parse(match[1] + "-" + match[2] + "-" + match[3] + "T" +
    match[4] + ":" + match[5] + ":" + match[6] + (match[7] || "") + (match[8] || "Z"));
}

/**
 * 조회된 전체 기간에서 MMSI별 마지막 유효 수신 위치 1개를 복제한다.
 * 실시간 현재 위치/입출항 지점이 아니다. 원천 피처 및 geometry는 변경하지 않는다.
 */
function buildAisLatestPositionFeatures(pointFeatures, config) {
  var source = Array.isArray(pointFeatures) ? pointFeatures : (pointFeatures ? [pointFeatures] : []);
  var latest = Object.create(null);
  source.forEach(function (feature) {
    if (!feature) return;
    var attrs = feature.attributes || {};
    var mmsi = String(attrs.mmsi == null ? "" : attrs.mmsi).trim();
    var time = aisReceivedTimeValue(attrs.recv_time);
    var geometry = feature.geometry;
    if (!/^\d{9}$/.test(mmsi) || !isFinite(time) || !geometry ||
        geometry.CLASS_NAME !== "OpenLayers.Geometry.Point" ||
        !isFinite(geometry.x) || !isFinite(geometry.y)) return;
    // 동시각 중복은 속성/좌표 기준으로 결정해 API 응답 순서에 영향받지 않는다.
    var tieKey = JSON.stringify(Object.keys(attrs).sort().map(function (key) {
      return [key, attrs[key]];
    })) + "|" + geometry.x + "|" + geometry.y;
    var previous = latest[mmsi];
    if (!previous || time > previous.time || (time === previous.time && tieKey > previous.tieKey)) {
      latest[mmsi] = { feature: feature, time: time, tieKey: tieKey };
    }
  });
  return Object.keys(latest).sort().map(function (mmsi) {
    var feature = latest[mmsi].feature;
    var attributes = Object.assign({}, feature.attributes, {
      mmsi: mmsi,
      layerTitle: config.title,
      layerName: config.title,
      layerCode: config.name
    });
    return new OpenLayers.Feature.Vector(feature.geometry.clone(), attributes);
  });
}

/**
 * WFS XML 문서에서 현재 레이어에 해당하는 feature 노드를 찾는다.
 */
function getFeatureNodes(xmlDoc, layerName) {
  var nodes = xmlDoc.getElementsByTagNameNS("*", layerName.toLowerCase());

  if (!nodes || nodes.length === 0) {
    nodes = xmlDoc.getElementsByTagNameNS("*", layerName);
  }

  return nodes;
}

/**
 * 레이어 설정값을 기준으로 OpenLayers VectorLayer와 스타일을 생성한다.
 */
function createVectorLayer(layerTitle, color, config) {
  config = Object.assign({ color: color }, config || {});

  return new OpenLayers.Layer.Vector(layerTitle, {
    renderers: MapStyleRules.getRenderers(config),
    styleMap: MapStyleRules.createStyleMap(config)
  });
}

/** 기존 호출부 호환용: 실제 스타일 규칙은 map-style-rules.js에서 관리한다. */
function getAisTrackStyleMap(config) {
  return MapStyleRules.createStyleMap(Object.assign({ styleByMmsi: true }, config || {}));
}

function getColorByMmsi(mmsi) {
  return MapStyleRules.colorByMmsi(mmsi);
}


/**
 * WFS feature 노드를 OpenLayers Feature 배열로 변환한다.
 */
function parseFeatures(featureNodes, layerName, layerTitle) {
  var features = [];

  for (var i = 0; i < featureNodes.length; i++) {
    var featureNode = featureNodes[i];

    var attrs = getAllAttributes(featureNode);
    attrs.layerTitle = layerTitle;
    attrs.layerName = layerName;

    var geometries = parseGmlGeometries(featureNode);

    geometries.forEach(function (geometry) {
      features.push(new OpenLayers.Feature.Vector(geometry, attrs));
    });
  }

  return features;
}

/**
 * 레이어 목록에 표시되는 피처 개수를 갱신한다.
 */
function updateLayerCount(layerName, count) {
  layerFeatureCounts[layerName] = count;

  var countEl = document.getElementById("layerCount_" + layerName);
  if (!countEl) return;

  countEl.textContent = " (" + count + ")";
}

/** 로딩된 피처를 하위 범례 규칙별로 집계한다. */
function updateLayerCategoryCounts(layerName, features) {
  var config = layerConfigMap[layerName];
  if (!config || !config.legendCategories || typeof config.legendCategory !== "function") return;

  var counts = {};
  config.legendCategories.forEach(function (category) { counts[category.key] = 0; });
  (features || []).forEach(function (feature) {
    var key = config.legendCategory(feature);
    if (Object.prototype.hasOwnProperty.call(counts, key)) counts[key] += 1;
  });
  layerCategoryCounts[layerName] = counts;

  config.legendCategories.forEach(function (category) {
    var countEl = document.getElementById(
      "layerCategoryCount_" + layerName + "_" + category.key
    );
    if (countEl) countEl.textContent = " (" + counts[category.key] + ")";
  });
}

/**
 * WFS GML의 Point/LineString/Polygon을 원본 공간유형에 맞게 변환한다.
 * MultiPoint/MultiLineString/MultiSurface는 구성 geometry별 Feature로 분리한다.
 */
function parseGmlGeometries(featureNode) {
  var geometryNodes = featureNode.getElementsByTagNameNS("*", "ag_geom");
  var geometryRoot = geometryNodes && geometryNodes.length ? geometryNodes[0] : featureNode;
  var geometries = [];

  var polygonNodes = geometryRoot.getElementsByTagNameNS(
    "http://www.opengis.net/gml",
    "Polygon"
  );

  for (var polygonIndex = 0; polygonIndex < polygonNodes.length; polygonIndex++) {
    var polygonNode = polygonNodes[polygonIndex];
    var rings = [];
    var exteriorNodes = polygonNode.getElementsByTagNameNS(
      "http://www.opengis.net/gml",
      "exterior"
    );
    var interiorNodes = polygonNode.getElementsByTagNameNS(
      "http://www.opengis.net/gml",
      "interior"
    );

    if (exteriorNodes.length) {
      var exteriorPoints = parseFirstPosList(exteriorNodes[0]);
      if (exteriorPoints.length >= 3) {
        rings.push(new OpenLayers.Geometry.LinearRing(exteriorPoints));
      }
    }

    for (var interiorIndex = 0; interiorIndex < interiorNodes.length; interiorIndex++) {
      var interiorPoints = parseFirstPosList(interiorNodes[interiorIndex]);
      if (interiorPoints.length >= 3) {
        rings.push(new OpenLayers.Geometry.LinearRing(interiorPoints));
      }
    }

    if (rings.length) geometries.push(new OpenLayers.Geometry.Polygon(rings));
  }

  if (geometries.length) return geometries;

  var pointNodes = geometryRoot.getElementsByTagNameNS(
    "http://www.opengis.net/gml",
    "Point"
  );

  for (var pointIndex = 0; pointIndex < pointNodes.length; pointIndex++) {
    var pointValues = parseFirstPosition(pointNodes[pointIndex]);
    if (pointValues.length >= 2) {
      geometries.push(new OpenLayers.Geometry.Point(pointValues[0], pointValues[1]));
    }
  }

  if (geometries.length) return geometries;

  var lineNodes = geometryRoot.getElementsByTagNameNS(
    "http://www.opengis.net/gml",
    "LineString"
  );

  for (var lineIndex = 0; lineIndex < lineNodes.length; lineIndex++) {
    var linePoints = parseFirstPosList(lineNodes[lineIndex]);
    if (linePoints.length >= 2) {
      geometries.push(new OpenLayers.Geometry.LineString(linePoints));
    }
  }

  if (geometries.length) return geometries;

  // 알려지지 않은 GML 래퍼는 posList 단위의 선으로 안전하게 표시한다.
  var posListNodes = geometryRoot.getElementsByTagNameNS(
    "http://www.opengis.net/gml",
    "posList"
  );

  for (var i = 0; i < posListNodes.length; i++) {
    var points = parsePositionList(posListNodes[i]);

    if (points.length >= 2) {
      geometries.push(new OpenLayers.Geometry.LineString(points));
    }
  }

  return geometries;
}

/** 첫 번째 gml:posList를 좌표점 배열로 변환한다. */
function parseFirstPosList(node) {
  var posListNodes = node.getElementsByTagNameNS(
    "http://www.opengis.net/gml",
    "posList"
  );
  return posListNodes.length ? parsePositionList(posListNodes[0]) : [];
}

/** gml:posList의 srsDimension을 반영해 X/Y 좌표만 사용한다. */
function parsePositionList(posListNode) {
  var text = (posListNode.textContent || "").trim();
  if (!text) return [];
  var nums = text.split(/\s+/).map(Number);
  var dimension = gmlCoordinateDimension(posListNode);
  var points = [];

  for (var i = 0; i + 1 < nums.length; i += dimension) {
    if (!isFinite(nums[i]) || !isFinite(nums[i + 1])) continue;
    points.push(new OpenLayers.Geometry.Point(nums[i], nums[i + 1]));
  }

  return points;
}

/** Point의 gml:pos 좌표를 숫자 배열로 반환한다. */
function parseFirstPosition(pointNode) {
  var posNodes = pointNode.getElementsByTagNameNS(
    "http://www.opengis.net/gml",
    "pos"
  );
  if (!posNodes.length) return [];
  return (posNodes[0].textContent || "").trim().split(/\s+/).map(Number)
    .filter(function (value) { return isFinite(value); });
}

/** posList 또는 상위 geometry의 srsDimension. 없으면 2차원으로 처리한다. */
function gmlCoordinateDimension(node) {
  var current = node;
  while (current) {
    if (current.getAttribute) {
      var value = Number(current.getAttribute("srsDimension") || current.getAttribute("dimension"));
      if (isFinite(value) && value >= 2) return value;
    }
    current = current.parentNode;
  }
  return 2;
}

/**
 * WFS feature 노드에서 geometry를 제외한 속성값을 추출한다.
 */
function getAllAttributes(featureNode) {
  var attrs = {};
  var children = featureNode.childNodes;

  for (var i = 0; i < children.length; i++) {
    var node = children[i];

    if (node.nodeType !== 1) continue;

    var tagName = node.localName || node.nodeName;

    if (isGeometryTag(tagName)) continue;

    attrs[tagName] = (node.textContent || "").trim();
  }

  return attrs;
}

/**
 * 속성 추출 시 제외할 geometry 관련 태그인지 확인한다.
 */
function isGeometryTag(tagName) {
  return [
    "boundedBy",
    "ag_geom",
    "MultiSurface",
    "surfaceMember",
    "MultiLineString",
    "MultiCurve",
    "curveMember",
    "Curve",
    "LineString",
    "lineStringMember",
    "posList",
    "Polygon",
    "MultiPolygon",
    "polygonMember",
    "exterior",
    "interior",
    "outerBoundaryIs",
    "innerBoundaryIs",
    "LinearRing",
    "Point",
    "MultiPoint",
    "pointMember",
    "pos"
  ].indexOf(tagName) >= 0;
}

/**
 * 일반 레이어용 SelectFeature를 현재 표시 레이어 구성에 맞춰 갱신한다.
 * previewImage 레이어는 selectable:false이므로 이 컨트롤에 포함되지 않는다.
 */
function refreshSelectControl() {
  var layerNames = Object.keys(khoaLayers).filter(function (key) {
    var config = layerConfigMap[key];
    var layer = khoaLayers[key];

    return (
      layer &&
      layer.getVisibility() &&
      !layer.isHelperLayer &&
      (!config || config.selectable !== false)
    );
  }).sort(function (nameA, nameB) {
    var configA = layerConfigMap[nameA] || {};
    var configB = layerConfigMap[nameB] || {};
    var orderA = Number.isFinite(configA.renderOrder) ? configA.renderOrder : 100;
    var orderB = Number.isFinite(configB.renderOrder) ? configB.renderOrder : 100;

    // SelectFeature의 RootContainer는 배열의 뒤쪽 레이어를 나중에 그린다.
    // 경계선처럼 서로 겹치는 레이어의 화면 위계를 설정값으로 고정한다.
    return orderA - orderB;
  });

  var signature = layerNames.join("|");

  if (selectControl && selectControlLayerSignature === signature) {
    return;
  }

  if (selectControl) {
    baseMap.removeControl(selectControl);
    selectControl.destroy();
    selectControl = null;
  }

  selectControlLayerSignature = signature;

  if (layerNames.length === 0) return;

  var layers = layerNames.map(function (key) {
    return khoaLayers[key];
  });

  selectControl = new OpenLayers.Control.SelectFeature(layers, {
    hover: false,
    multiple: false,
    onSelect: onFeatureSelect,
    onUnselect: onFeatureUnselect
  });

  baseMap.addControl(selectControl);

  if (selectControl.handlers && selectControl.handlers.feature) {
    selectControl.handlers.feature.stopDown = false;
    selectControl.handlers.feature.stopUp = false;
  }

  selectControl.activate();
}

/**
 * 지도 피처 클릭 시 속성정보 팝업을 생성한다.
 */
function onFeatureSelect(feature) {
  closeCurrentPopup();
  if (typeof AisTrackQuery !== "undefined" && AisTrackQuery.openVesselPopup(feature, "khoa")) return;

  var attrs = feature.attributes || {};

  var html = makePopupHtml(attrs);
  var center = feature.geometry.getBounds().getCenterLonLat();

  currentPopup = new OpenLayers.Popup.FramedCloud(
    "khoaPopup",
    center,
    null,
    html,
    null,
    true,
    function () {
      if (selectControl) {
        selectControl.unselect(feature);
      }
    }
  );

  feature.popup = currentPopup;
  currentPopupFeature = feature;
  baseMap.addPopup(currentPopup);
}

/**
 * Zone 레이어에 연결된 전략도면 이미지를 모달로 표시한다.
 */
function openStrategyMapPreview(config, feature) {
  var modal = document.getElementById("strategyMapModal");
  var title = document.getElementById("strategyMapModalTitle");
  var image = document.getElementById("strategyMapModalImage");

  if (!modal || !title || !image) return;

  currentStrategyMapFeature = feature;
  title.textContent = config.title + " · 축척 " + config.previewScale;
  image.src = config.previewImage;
  image.alt = config.title + " 전략도면 (축척 " + config.previewScale + ")";
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
}

/**
 * 전략도면 이미지 모달을 닫고 선택된 Zone 피처를 해제한다.
 */
function closeStrategyMapPreview(event) {
  if (event && event.target !== event.currentTarget) return;

  var modal = document.getElementById("strategyMapModal");
  var image = document.getElementById("strategyMapModalImage");

  if (modal) {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
  }

  if (image) {
    image.removeAttribute("src");
  }

  currentStrategyMapFeature = null;
}

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    closeStrategyMapPreview();
  }
});

/**
 * 피처 선택 해제 시 연결된 팝업을 제거한다.
 */
function onFeatureUnselect(feature) {
  if (typeof AisTrackQuery !== "undefined") AisTrackQuery.closeVesselPopup();
  if (feature.popup) {
    baseMap.removePopup(feature.popup);
    feature.popup.destroy();
    feature.popup = null;
  }

  currentPopup = null;
}

/**
 * 현재 열려있는 속성 팝업을 닫는다.
 */
function closeCurrentPopup() {
  if (typeof AisTrackQuery !== "undefined") AisTrackQuery.closeVesselPopup();
  if (currentPopup) {
    baseMap.removePopup(currentPopup);
    currentPopup.destroy();
    currentPopup = null;
  }

  if (currentPopupFeature) {
    currentPopupFeature.popup = null;
    currentPopupFeature = null;
  }
}

/**
 * 피처 속성값을 팝업 HTML 테이블로 만든다.
 */
function makePopupHtml(attrs, view) {
  var keys = getPopupKeys(attrs);

  var html = "";

  html += "<div style='font-size:13px; line-height:1.5; min-width:340px; max-width:560px;'>";
  var queryHtml = typeof AisTrackQuery !== "undefined" ? AisTrackQuery.popupHtml(attrs, view) : "";
  if (queryHtml) {
    html += queryHtml + "<details><summary>수신 속성 전체 보기</summary>";
  } else {
    html += "<b style='font-size:15px;'>속성정보</b>";
    html += "<hr style='margin:6px 0;'>";
  }
  html += "<table style='border-collapse:collapse; width:100%;'>";

  keys.forEach(function (key) {
    html += "";
    html += "<tr>";
    html += "<th style='text-align:left; vertical-align:top; width:40%; padding:3px 6px; border-bottom:1px solid #ddd; background:#f5f5f5;'>";
    html += safe(getFieldKorName(key));
    html += "</th>";
    html += "<td style='vertical-align:top; padding:3px 6px; border-bottom:1px solid #ddd; word-break:break-all;'>";
    html += safe(attrs[key]);
    html += "</td>";
    html += "</tr>";
  });

  html += "</table>";
  html += makeExternalServiceLinkHtml(attrs);
  if (queryHtml) html += "</details>";
  html += "</div>";

  return html;
}

/**
 * 레이어 설정에 외부 서비스가 등록된 경우 팝업 하단 링크를 생성한다.
 */
function makeExternalServiceLinkHtml(attrs) {
  var layerCode = attrs.layerCode || attrs.layerName || "";
  var config = layerConfigMap[layerCode];

  if (!config || !config.externalLink) {
    return "";
  }

  var link = config.externalLink;

  return (
    "<div style='margin-top:10px; text-align:center;'>" +
    "<a href='" + safe(link.url) + "' target='_blank' rel='noopener noreferrer' " +
    "style='display:block; padding:8px 10px; border-radius:4px; " +
    "background:#2f5fa7; color:#fff; font-weight:bold; text-decoration:none;'>" +
    safe(link.label) +
    "</a>" +
    "</div>"
  );
}

/**
 * 팝업에 표시할 속성 키 순서를 정렬한다.
 */
function getPopupKeys(attrs) {
  var priority = [
    "layerTitle",
    "fid",
    "mmsi",
    "vessel_name",
    "recv_time",
    "track_date",
    "start_time",
    "end_time",
    "point_count",
    "avg_sog",
    "latitude",
    "longitude",
    "sog",
    "cog",
    "status",
    "vessel",
    "avg_cog",
    "country",
    "heading",
    "survey_date",
    "zone_nm",
    "rgn_nm",
    "rfrnc_info_no",
    "rfrnc_info_scal",
    "rfrnc_info_nm",
    "rel_rglt",
    "rel_dept",
    "zone_expln",
    "rel_img_path",
    "objectid",
    "objnum",
    "pbinst",
    "mnymd",
    "enclev",
    "enc_no",
    "gubun",
    "nation",
    "inform",
    "ninform",
    "scamin",
    "id",
    "ctgry_cd",
    "rgn_cd",
    "exmn_se",
    "exmn_yr",
    "exmn_inst",
    "layerName",
    "layerCode",
    "feature_id"
  ];

  var keys = [];

  priority.forEach(function (key) {
    if (attrs.hasOwnProperty(key)) {
      keys.push(key);
    }
  });

  Object.keys(attrs).forEach(function (key) {
    if (keys.indexOf(key) < 0) {
      keys.push(key);
    }
  });

  return keys;
}

/**
 * 속성 키에 대응하는 한글 필드명을 반환한다.
 */
function getFieldKorName(key) {
  return FIELD_NAME_MAP[key] || key;
}

/**
 * HTML에 안전하게 출력되도록 값을 escape 처리한다.
 */
function safe(value) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
