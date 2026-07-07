var khoaLayers = {};
var selectControl = null;
var currentPopup = null;

var layerConfigMap = {};
var layerGroups = [];

// field-map-*.js에서 registerFieldNameMap()으로 계속 추가됨
var FIELD_NAME_MAP = {};

function registerFieldNameMap(fieldMap) {
  Object.keys(fieldMap).forEach(function (key) {
    FIELD_NAME_MAP[key] = fieldMap[key];
  });
}

/**
 * 레이어 설정 등록
 */
function registerLayerConfigs(configs) {
  configs.forEach(function (config) {
    layerConfigMap[config.name] = config;

    if (layerGroups.indexOf(config.group) < 0) {
      layerGroups.push(config.group);
    }
  });
}

/**
 * 왼쪽 레이어 패널 초기화
 */
function initLayerPanel() {
  renderLayerPanel();
  bindLayerPanelEvents();
  loadDefaultCheckedLayers();
}

/**
 * 왼쪽 레이어 패널 자동 생성
 */
function renderLayerPanel() {
  var panel = document.getElementById("layerPanel");
  if (!panel) return;

  var html = "<div class='layer-panel-title'>레이어 목록</div>";

  layerGroups.forEach(function (groupName, groupIndex) {
    var groupId = "layerGroup_" + groupIndex;

    html += ""
      + "<div class='layer-group'>"
      + "<div class='layer-group-title' onclick='toggleLayerGroup(\"" + groupId + "\")'>"
      + "<span>▾</span> " + safe(groupName)
      + "</div>"
      + "<div id='" + groupId + "' class='layer-group-body'>";

    var subGroups = getUniqueGroups(groupName, "subGroup");

    subGroups.forEach(function (subGroupName, subIndex) {
      var hasSubGroup = subGroupName !== "_NO_SUB_GROUP_";
      var subGroupId = groupId + "_sub_" + subIndex;

      if (hasSubGroup) {
        html += ""
          + "<div class='layer-sub-group'>"
          + "<div class='layer-sub-group-title' onclick='toggleLayerGroup(\"" + subGroupId + "\")'>"
          + "<span>▾</span> " + safe(subGroupName)
          + "</div>"
          + "<div id='" + subGroupId + "' class='layer-sub-group-body'>";
      }

      var middleGroups = getUniqueMiddleGroups(groupName, subGroupName);

      middleGroups.forEach(function (middleGroupName, middleIndex) {
        var hasMiddleGroup = middleGroupName !== "_NO_MIDDLE_GROUP_";
        var middleGroupId = subGroupId + "_mid_" + middleIndex;

        if (hasMiddleGroup) {
          html += ""
            + "<div class='layer-middle-group'>"
            + "<div class='layer-middle-group-title' onclick='toggleLayerGroup(\"" + middleGroupId + "\")'>"
            + "<span>▾</span> " + safe(middleGroupName)
            + "</div>"
            + "<div id='" + middleGroupId + "' class='layer-middle-group-body'>";
        }

        html += renderLayerItems(groupName, subGroupName, middleGroupName);

        if (hasMiddleGroup) {
          html += "</div></div>";
        }
      });

      if (hasSubGroup) {
        html += "</div></div>";
      }
    });

    html += "</div></div>";
  });

  panel.innerHTML = html;
}

/**
 * 레이어 아이템 생성
 */
function renderLayerItems(groupName, subGroupName, middleGroupName) {
  var html = "";

  Object.keys(layerConfigMap).forEach(function (layerName) {
    var config = layerConfigMap[layerName];

    if (config.group !== groupName) return;
    if ((config.subGroup || "_NO_SUB_GROUP_") !== subGroupName) return;
    if ((config.middleGroup || "_NO_MIDDLE_GROUP_") !== middleGroupName) return;

    html += ""
      + "<label class='layer-item' id='layerItem_" + safe(config.name) + "'>"
      + "<input type='checkbox' class='layer-checkbox' data-layer='" + safe(config.name) + "' "
      + (config.checked ? "checked" : "")
      + ">"
      + "<span class='layer-color' style='background:" + safe(config.color || "#ff0000") + "'></span>"
      + "<span class='layer-title-text'>" + safe(config.title) + "</span>"
      + "<span class='layer-count' id='layerCount_" + safe(config.name) + "'></span>"
      + "</label>";
  });

  return html;
}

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

function toggleLayerGroup(groupId) {
  var body = document.getElementById(groupId);
  if (!body) return;

  body.style.display = body.style.display === "none" ? "block" : "none";
}

/**
 * 레이어 체크박스 이벤트
 */
function bindLayerPanelEvents() {
  var checkboxes = document.querySelectorAll(".layer-checkbox");

  checkboxes.forEach(function (checkbox) {
    checkbox.addEventListener("change", function () {
      var layerName = this.getAttribute("data-layer");

      if (this.checked) {
        showKhoaLayer(layerName);
      } else {
        hideKhoaLayer(layerName);
      }
    });
  });
}

/**
 * checked: true인 레이어 기본 로딩
 */
function loadDefaultCheckedLayers() {
  var checkboxes = document.querySelectorAll(".layer-checkbox:checked");

  checkboxes.forEach(function (checkbox) {
    showKhoaLayer(checkbox.getAttribute("data-layer"));
  });
}

/**
 * 레이어 켜기
 */
function showKhoaLayer(layerName) {
  var layer = khoaLayers[layerName];

  if (layer) {
    layer.setVisibility(true);
    refreshSelectControl();
    return;
  }

  var config = layerConfigMap[layerName];

  if (!config) {
    console.warn("레이어 설정 없음:", layerName);
    return;
  }
// 해상풍력 geojson땜시;;
  if (config.type === "geojson") {
    addGeoJsonLayer(config);
  } else {
    addKhoaWfsLayer(config);
  }
}

/**
 * 레이어 끄기
 */
function hideKhoaLayer(layerName) {
  var layer = khoaLayers[layerName];

  if (!layer) return;

  layer.setVisibility(false);
  closeCurrentPopup();
  refreshSelectControl();
}

/**
 * 개방海 WFS 레이어 추가
 */
function addKhoaWfsLayer(config) {
  var layerTitle = config.title;
  var layerName = config.name;
  var color = config.color || "#ff0000";

  if (khoaLayers[layerName]) {
    khoaLayers[layerName].setVisibility(true);
    refreshSelectControl();
    return;
  }

  var url = "/api/khoa/wfs?layer=" + encodeURIComponent(layerName);

  fetch(url)
    .then(function (response) {
      if (!response.ok) throw new Error("WFS 요청 실패: " + response.status);
      return response.text();
    })
    .then(function (xmlText) {
      var xmlDoc = new DOMParser().parseFromString(xmlText, "text/xml");
      var featureNodes = getFeatureNodes(xmlDoc, layerName);
      var vectorLayer = createVectorLayer(layerTitle, color);
      var features = parseFeatures(featureNodes, layerName, layerTitle);

      if (features.length > 0) {
        vectorLayer.addFeatures(features);
      }

      baseMap.addLayer(vectorLayer);
      khoaLayers[layerName] = vectorLayer;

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
      alert(layerTitle + " WFS 레이어를 불러오지 못했습니다.");
    });
}

function addGeoJsonLayer(config) {
  var layerTitle = config.title;
  var layerName = config.name;
  var color = config.color || "#00BCD4";

  if (khoaLayers[layerName]) {
    khoaLayers[layerName].setVisibility(true);
    refreshSelectControl();
    return;
  }

  fetch(config.url)
    .then(function (response) {
      if (!response.ok) throw new Error("GeoJSON 요청 실패: " + response.status);
      return response.json();
    })
    .then(function (geojsonData) {
      var vectorLayer = createVectorLayer(layerTitle, color);

      var geojsonFormat = new OpenLayers.Format.GeoJSON({
        externalProjection: new OpenLayers.Projection("EPSG:4326"),
        internalProjection: baseMap.getProjectionObject()
      });

      var features = geojsonFormat.read(geojsonData);

      if (features && features.length > 0) {
        vectorLayer.addFeatures(features);
      }

      baseMap.addLayer(vectorLayer);
      khoaLayers[layerName] = vectorLayer;

      refreshSelectControl();

      var bounds = vectorLayer.getDataExtent();
      if (bounds && config.zoomTo !== false) {
        baseMap.zoomToExtent(bounds);
      }

      updateLayerCount(layerName, features ? features.length : 0);

      console.log(layerTitle + " GeoJSON 추가 완료:", features ? features.length : 0);
    })
    .catch(function (error) {
      console.error(layerTitle + " GeoJSON 로딩 오류:", error);
      alert(layerTitle + " GeoJSON 레이어를 불러오지 못했습니다.");
    });
}



function getFeatureNodes(xmlDoc, layerName) {
  var nodes = xmlDoc.getElementsByTagNameNS("*", layerName.toLowerCase());

  if (!nodes || nodes.length === 0) {
    nodes = xmlDoc.getElementsByTagNameNS("*", layerName);
  }

  return nodes;
}

function createVectorLayer(layerTitle, color) {
  return new OpenLayers.Layer.Vector(layerTitle, {
    styleMap: new OpenLayers.StyleMap({
      "default": new OpenLayers.Style({
        strokeColor: color,
        strokeWidth: 3,
        strokeOpacity: 0.95,
        fillColor: color,
        fillOpacity: 0.08,
        pointRadius: 6
      }),
      "select": new OpenLayers.Style({
        strokeColor: "#ffff00",
        strokeWidth: 5,
        strokeOpacity: 1,
        fillColor: "#ffff00",
        fillOpacity: 0.15
      })
    })
  });
}

function parseFeatures(featureNodes, layerName, layerTitle) {
  var features = [];

  for (var i = 0; i < featureNodes.length; i++) {
    var featureNode = featureNodes[i];

    var attrs = getAllAttributes(featureNode);
    attrs.layerTitle = layerTitle;
    attrs.layerName = layerName;

    var geometries = parseLineGeometries(featureNode);

    geometries.forEach(function (geometry) {
      features.push(new OpenLayers.Feature.Vector(geometry, attrs));
    });
  }

  return features;
}

function updateLayerCount(layerName, count) {
  var countEl = document.getElementById("layerCount_" + layerName);
  if (!countEl) return;

  countEl.textContent = " (" + count + ")";
}

function parseLineGeometries(featureNode) {
  var geometries = [];

  var posListNodes = featureNode.getElementsByTagNameNS(
    "http://www.opengis.net/gml",
    "posList"
  );

  for (var i = 0; i < posListNodes.length; i++) {
    var nums = posListNodes[i].textContent.trim().split(/\s+/).map(Number);
    var points = [];

    for (var j = 0; j < nums.length; j += 2) {
      if (isNaN(nums[j]) || isNaN(nums[j + 1])) continue;
      points.push(new OpenLayers.Geometry.Point(nums[j], nums[j + 1]));
    }

    if (points.length >= 2) {
      geometries.push(new OpenLayers.Geometry.LineString(points));
    }
  }

  return geometries;
}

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

function isGeometryTag(tagName) {
  return [
    "boundedBy",
    "ag_geom",
    "MultiLineString",
    "LineString",
    "lineStringMember",
    "posList",
    "Polygon",
    "MultiPolygon",
    "polygonMember",
    "outerBoundaryIs",
    "innerBoundaryIs",
    "LinearRing"
  ].indexOf(tagName) >= 0;
}

function refreshSelectControl() {
  if (selectControl) {
    baseMap.removeControl(selectControl);
    selectControl.destroy();
    selectControl = null;
  }

  var layers = Object.keys(khoaLayers)
    .map(function (key) {
      return khoaLayers[key];
    })
    .filter(function (layer) {
      return layer.getVisibility();
    });

  if (layers.length === 0) return;

  selectControl = new OpenLayers.Control.SelectFeature(layers, {
    hover: false,
    multiple: false,
    onSelect: onFeatureSelect,
    onUnselect: onFeatureUnselect
  });

  baseMap.addControl(selectControl);
  selectControl.activate();
}

function onFeatureSelect(feature) {
  closeCurrentPopup();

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
  baseMap.addPopup(currentPopup);
}

function onFeatureUnselect(feature) {
  if (feature.popup) {
    baseMap.removePopup(feature.popup);
    feature.popup.destroy();
    feature.popup = null;
  }

  currentPopup = null;
}

function closeCurrentPopup() {
  if (currentPopup) {
    baseMap.removePopup(currentPopup);
    currentPopup.destroy();
    currentPopup = null;
  }
}

function makePopupHtml(attrs) {
  var keys = getPopupKeys(attrs);

  var html = "";
  html += "<div style='font-size:13px; line-height:1.5; min-width:340px; max-width:560px;'>";
  html += "<b style='font-size:15px;'>속성정보</b>";
  html += "<hr style='margin:6px 0;'>";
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
  html += "</div>";

  return html;
}

function getPopupKeys(attrs) {
  var priority = [
    "layerTitle",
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
    "layerName"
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

function getFieldKorName(key) {
  return FIELD_NAME_MAP[key] || key;
}

function safe(value) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}