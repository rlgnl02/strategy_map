/**
 * QGIS ↔ 웹 표현 규칙의 관리 지점 (OpenLayers 2).
 * 데이터 URL/레이어 켜기/항적 생성/클릭 동작은 기존 파일에서 관리한다.
 * AIS 위치는 SVG + heading을 적용한다. 다른 QGIS 규칙은 확인 후 순차 적용한다.
 * GPKG/QML 스타일을 자동으로 읽는 파일은 아니다.
 */
var MapStyleRules = (function () {
  "use strict";

  var profiles = {
    MSR_PERMIT_AREA: {
      // 조사범위 보조 레이어: 해상풍력과 겹치지 않도록 빗금 없이 옅게 채운다.
      base: { color: "#2F5597", strokeColor: "#2F5597", fill: true,
        fillOpacity: 0.04, strokeWidth: 2, strokeOpacity: 0.9,
        strokeDashstyle: "dash" },
      fields: { approval: null, surveyStatus: null },
      rules: [{
        matches: function () { return true; },
        symbolizer: {},
        select: { fillColor: "#FFFF00", fillOpacity: 0.08,
          strokeColor: "#FFFF00", strokeWidth: 4 }
      }]
    },
    MSR_PERMIT_POINT: {
      // QGIS 2단계 규칙: 승인상태=채움색, 오늘 기준 조사상태=점선 테두리색.
      base: { color: "#888888", strokeColor: "#888888", strokeWidth: 2,
        strokeDashstyle: "dot", pointShape: "circle", pointRadius: 8,
        pointFillOpacity: 1 },
      fields: { approval: "허가동의", surveyStart: "조사시작",
        surveyEnd: "조사종료", representative: "is_repr" },
      rules: [{
        matches: function () { return true; },
        symbolizer: {
          fillColor: function (attrs, fields) {
            return surveyApprovalColor(attrs[fields.approval]);
          },
          strokeColor: function (attrs, fields) {
            return surveyStatusColor(attrs[fields.surveyStart], attrs[fields.surveyEnd]);
          },
          strokeDashstyle: "dot"
        }
      }]
    },
    MSR_PERMIT_POINT_ALL: {
      // 대표점 규칙과 별도로 원천의 모든 조사지점을 확대 확인할 때 사용한다.
      base: { color: "#E91E63", strokeColor: "#FFFFFF", strokeWidth: 1,
        pointShape: "circle", pointRadius: 2.5, pointFillOpacity: 0.85 },
      fields: {},
      rules: []
    },
    MSR_PERMIT_LINE: {
      // 조사경로 보조 레이어: 상태 분류 없이 남색 실선으로 표시한다.
      base: { color: "#2F5597", strokeColor: "#2F5597",
        strokeOpacity: 0.9, fill: false, fillOpacity: 0,
        strokeWidth: 2, strokeDashstyle: "solid" },
      fields: { group: "group" },
      rules: []
    },
    AIS_POINT: {
      // 북향 SVG를 heading(북쪽 0°, 시계방향)만큼 회전한다.
      // 200만 전체지도에서는 원천점이 뭉치지 않도록 작게, VWorld 상세지도는 12px로 표시한다.
      base: { color: "#7CFF63", strokeColor: "#138A19", strokeWidth: 1,
        pointShape: "circle", pointRadius: 3, pointFillOpacity: 1,
        externalGraphic: "/img/ais_ship_green.svg", graphicSize: 8,
        selectedGraphicSize: 12, rotateByHeading: true },
      fields: { mmsi: "mmsi", heading: "heading", time: "recv_time" },
      views: { vworld: { graphicSize: 12, selectedGraphicSize: 16 } },
      rules: []
    },
    AIS_LATEST_POSITION: {
      // 동일 원천 SVG를 크게 표시. 유효하지 않은 heading은 방향 없는 원으로 표시.
      base: { color: "#7CFF63", strokeColor: "#138A19", strokeWidth: 2,
        pointShape: "circle", pointRadius: 6, pointFillOpacity: 1,
        externalGraphic: "/img/ais_ship_green.svg", graphicSize: 20,
        selectedGraphicSize: 24, rotateByHeading: true },
      fields: { mmsi: "mmsi", heading: "heading", time: "recv_time" },
      rules: []
    },
    AIS_TRACK_POSITION: {
      // 선택 기간의 중간 방향 표식. 전체 포인트가 아닌 간격 표본만 표시한다.
      base: { color: "#7CFF63", strokeColor: "#138A19", strokeWidth: 1,
        pointShape: "circle", pointRadius: 2, pointFillOpacity: 1,
        externalGraphic: "/img/ais_ship_green.svg", graphicSize: 8,
        selectedGraphicSize: 10, rotateByHeading: true },
      fields: { mmsi: "mmsi", heading: "heading", time: "recv_time" },
      rules: []
    },
    AIS_TRACK_ENDPOINTS: {
      base: { color: "#FFFFFF", strokeColor: "#173459", strokeWidth: 2,
        pointShape: "circle", pointRadius: 7, pointFillOpacity: 1 },
      rules: [{ matches: function () { return true; }, symbolizer: {
        graphicName: "circle",
        pointRadius: function (a) { return a.endpoint_kind === "day" ? 3 : 7; },
        fillColor: function (a) { return a.endpoint_kind === "day" ? "#AFC4D8" : "#FFFFFF"; },
        strokeColor: function (a) { return a.endpoint_kind === "day" ? "#526B86" : "#173459"; },
        strokeWidth: function (a) { return a.endpoint_kind === "day" ? 1 : 2; },
        externalGraphic: function (a) { return a.endpoint_kind === "final" ? "/img/ais_ship_green.svg" : ""; },
        rotation: function (a) { return headingOrNull(a.heading) || 0; },
        graphicWidth: function (a) { return a.endpoint_kind === "final" ? 24 : 0; },
        graphicHeight: function (a) { return a.endpoint_kind === "final" ? 24 : 0; },
        graphicXOffset: function (a) { return a.endpoint_kind === "final" ? -12 : 0; },
        graphicYOffset: function (a) { return a.endpoint_kind === "final" ? -12 : 0; },
        label: function (a) { return a.endpoint_label; },
        fontColor: function (a) { return a.endpoint_kind === "day" ? "#526B86" : "#173459"; },
        fontWeight: function (a) { return a.endpoint_kind === "day" ? "normal" : "bold"; },
        fontSize: function (a) { return a.endpoint_kind === "day" ? "11px" : "13px"; },
        labelYOffset: function (a) { return a.endpoint_kind === "day" ? 10 : 17; },
        labelOutlineColor: "#FFFFFF", labelOutlineWidth: 3
      } }]
    },
    AIS_TRACK: {
      base: { color: "#FF9800", strokeWidth: 2, styleByMmsi: true },
      fields: { mmsi: "mmsi", status: "status" },
      views: { vworld: { strokeWidth: 2 } },
      rules: []
    }
  };

  // 선박별 고정 항적색. 날짜/조회 순서/지도 종류와 무관하게 동일하게 적용한다.
  // QGIS도 같은 MMSI와 HEX로 맞추면 된다. 새 선박은 아래 표에 추가한다.
  var mmsiColors = {
    "440015000": "#1565C0", // 바다로 2호: 파랑
    "440600360": "#D32F2F", // 동해로호: 빨강
    "441093000": "#6A1B9A", // 온바다호: 보라
    "441282000": "#2E7D32"  // 바다로 1호: 초록
  };
  // 미등록 선박도 MMSI 해시로 일관된 색을 부여한다. 색의 중복은 가능하다.
  var palette = ["#2E7D32", "#1565C0", "#6A1B9A", "#D32F2F",
    "#00897B", "#5D4037", "#C2185B", "#455A64"];

  function merge() {
    var result = {};
    for (var i = 0; i < arguments.length; i++) {
      var source = arguments[i] || {};
      Object.keys(source).forEach(function (key) { result[key] = source[key]; });
    }
    return result;
  }

  function resolveConfig(config, view) {
    config = config || {};
    var profile = profiles[config.name] || {};
    return merge(config, profile.base, (profile.views || {})[view || "khoa"]);
  }

  function colorByMmsi(mmsi) {
    var key = String(mmsi == null ? "" : mmsi).trim() || "UNKNOWN";
    if (Object.prototype.hasOwnProperty.call(mmsiColors, key)) return mmsiColors[key];
    var hash = 0;
    for (var i = 0; i < key.length; i++) {
      hash = key.charCodeAt(i) + ((hash << 5) - hash);
    }
    return palette[Math.abs(hash) % palette.length];
  }

  function numberOr(value, fallback) {
    return typeof value === "number" ? value : fallback;
  }

  function headingOrNull(value) {
    if (typeof value !== "number" && typeof value !== "string") return null;
    if (typeof value === "string" && value.trim() === "") return null;
    var heading = Number(value);
    // 511 등의 무효값을 북향으로 취급하지 않으며 COG로 대체하지 않는다.
    return isFinite(heading) && heading >= 0 && heading < 360 ? heading : null;
  }

  function surveyApprovalColor(value) {
    var approval = String(value == null ? "" : value);
    if (approval.indexOf("허가") !== -1) return "#00B050";
    if (approval.indexOf("동의") !== -1) return "#0070C0";
    return "#888888";
  }

  // QGIS의 to_date(..., 'yyyy.M.d')와 같은 의미로 날짜만 비교한다.
  function surveyDateKey(value) {
    var match = String(value == null ? "" : value).trim()
      .match(/^(\d{4})[.\/-](\d{1,2})[.\/-](\d{1,2})$/);
    if (!match) return null;
    var year = Number(match[1]);
    var month = Number(match[2]);
    var day = Number(match[3]);
    var checked = new Date(year, month - 1, day);
    if (checked.getFullYear() !== year || checked.getMonth() !== month - 1 ||
        checked.getDate() !== day) return null;
    return year * 10000 + month * 100 + day;
  }

  function todayDateKey() {
    var today = new Date();
    return today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
  }

  function surveyStatusColor(startValue, endValue) {
    var start = surveyDateKey(startValue);
    var end = surveyDateKey(endValue);
    var today = todayDateKey();
    if (end !== null && end < today) return "#00B050"; // 조사완료
    if (start !== null && end !== null && start <= today && today <= end) {
      return "#FF1493"; // 조사중
    }
    if (start !== null && start > today) return "#FF8200"; // 조사예정
    return "#888888";
  }

  function surveyApprovalKind(value) {
    var approval = String(value == null ? "" : value);
    if (approval.indexOf("허가") !== -1) return "permit";
    if (approval.indexOf("동의") !== -1) return "consent";
    return "pending";
  }

  function surveyStatusKind(startValue, endValue) {
    var start = surveyDateKey(startValue);
    var end = surveyDateKey(endValue);
    var today = todayDateKey();
    if (end !== null && end < today) return "completed";
    if (start !== null && end !== null && start <= today && today <= end) return "ongoing";
    if (start !== null && start > today) return "planned";
    return "unknown";
  }

  function surveyPointLegendKey(feature) {
    var attrs = feature && feature.attributes || feature || {};
    var approval = surveyApprovalKind(attrs["허가동의"]);
    var status = surveyStatusKind(attrs["조사시작"], attrs["조사종료"]);
    return approval + "_" + status;
  }

  /**
   * OpenLayers 2 SVG 렌더러에 폴리곤 사선 채움을 추가한다.
   * hatchColor가 있는 레이어만 대상으로 하며 다른 벡터 레이어의 렌더링은 유지한다.
   */
  function installSvgHatchSupport() {
    var SvgRenderer = typeof OpenLayers !== "undefined" && OpenLayers.Renderer &&
      OpenLayers.Renderer.SVG;
    if (!SvgRenderer || SvgRenderer.prototype._strategyMapHatchPatched) return;

    var originalSetStyle = SvgRenderer.prototype.setStyle;
    SvgRenderer.prototype.setStyle = function (node, style, options) {
      var result = originalSetStyle.apply(this, arguments);
      if (!node || !style || !style.hatchColor || !(options && options.isFilled)) return result;

      var svgRoot = this.rendererRoot || node.ownerSVGElement;
      if (!svgRoot || !svgRoot.insertBefore) return result;

      var spacing = numberOr(Number(style.hatchSpacing), 10);
      var width = numberOr(Number(style.hatchWidth), 1.25);
      var opacity = numberOr(Number(style.hatchOpacity), 0.8);
      var key = [style.hatchColor, style.fillColor, style.fillOpacity,
        spacing, width, opacity].join("_").replace(/[^a-zA-Z0-9_-]/g, "");
      var rootId = svgRoot.getAttribute("id") || "olSvg";
      var patternId = rootId + "_strategyHatch_" + key;
      var pattern = document.getElementById(patternId);

      if (!pattern) {
        var ns = "http://www.w3.org/2000/svg";
        var defs = svgRoot.getElementsByTagName("defs")[0];
        if (!defs) {
          defs = document.createElementNS(ns, "defs");
          svgRoot.insertBefore(defs, svgRoot.firstChild);
        }

        pattern = document.createElementNS(ns, "pattern");
        pattern.setAttribute("id", patternId);
        pattern.setAttribute("patternUnits", "userSpaceOnUse");
        pattern.setAttribute("width", spacing);
        pattern.setAttribute("height", spacing);

        var background = document.createElementNS(ns, "rect");
        background.setAttribute("width", spacing);
        background.setAttribute("height", spacing);
        background.setAttribute("fill", style.fillColor || "none");
        background.setAttribute("fill-opacity", numberOr(Number(style.fillOpacity), 0.08));
        pattern.appendChild(background);

        var hatch = document.createElementNS(ns, "path");
        hatch.setAttribute("d", "M-2,2 L2,-2 M0," + spacing + " L" + spacing +
          ",0 M" + (spacing - 2) + "," + (spacing + 2) + " L" + (spacing + 2) +
          "," + (spacing - 2));
        hatch.setAttribute("fill", "none");
        hatch.setAttribute("stroke", style.hatchColor);
        hatch.setAttribute("stroke-width", width);
        hatch.setAttribute("stroke-opacity", opacity);
        pattern.appendChild(hatch);
        defs.appendChild(pattern);
      }

      node.setAttribute("fill", "url(#" + patternId + ")");
      node.setAttribute("fill-opacity", 1);
      return result;
    };
    SvgRenderer.prototype._strategyMapHatchPatched = true;
  }

  function baseSymbolizer(config, feature, intent, fields) {
    var attrs = feature && feature.attributes || {};
    var selected = intent === "select";
    if (config.styleByMmsi) {
      var unapproved = attrs[fields.status || "status"] === "미승인";
      var trackColor = unapproved ? "#FF9800" : colorByMmsi(attrs[fields.mmsi || "mmsi"]);
      var width = config.strokeWidth || 4;
      return selected ? {
        strokeColor: "#FFFF00", strokeWidth: width + 2, strokeOpacity: 1,
        fillColor: "#FFFF00", fillOpacity: 0.85, pointRadius: 7
      } : {
        strokeColor: trackColor, strokeWidth: width, strokeOpacity: 0.95,
        strokeDashstyle: unapproved ? "dash" : "solid",
        fillColor: trackColor, fillOpacity: 0.25, pointRadius: 5, graphicName: "circle"
      };
    }
    var fill = config.fill !== false;
    var symbolizer = {
      strokeColor: selected ? "#FFFF00" : (config.strokeColor || config.color),
      strokeWidth: numberOr(config.strokeWidth, 4) + (selected ? 2 : 0),
      strokeOpacity: selected ? 1 : numberOr(config.strokeOpacity, 0.95),
      strokeDashstyle: config.strokeDashstyle || "solid",
      fill: fill, fillColor: config.color,
      fillOpacity: selected ? (fill ? 1 : 0) :
        numberOr(config.pointFillOpacity, numberOr(config.fillOpacity, 0.08)),
      graphicName: config.pointShape || "circle",
      pointRadius: numberOr(config.pointRadius, 6) + (selected ? 2 : 0)
    };
    if (config.hatchColor && !selected) {
      symbolizer.hatchColor = config.hatchColor;
      symbolizer.hatchOpacity = numberOr(config.hatchOpacity, 0.8);
      symbolizer.hatchSpacing = numberOr(config.hatchSpacing, 10);
      symbolizer.hatchWidth = numberOr(config.hatchWidth, 1.25);
    }
    if (config.externalGraphic) {
      var heading = config.rotateByHeading ? headingOrNull(attrs[fields.heading || "heading"]) : 0;
      var size = selected ? numberOr(config.selectedGraphicSize, 16) : numberOr(config.graphicSize, 12);
      // 방향 미상도 원천 포인트는 유지하되 방향 없는 원으로 표시한다.
      symbolizer.externalGraphic = heading === null ? "" : config.externalGraphic;
      symbolizer.rotation = heading === null ? 0 : heading;
      symbolizer.graphicWidth = size;
      symbolizer.graphicHeight = size;
      symbolizer.graphicXOffset = -size / 2;
      symbolizer.graphicYOffset = -size / 2;
      symbolizer.graphicOpacity = 1;
    }
    return symbolizer;
  }

  /**
   * rules: [{ enabled: true, matches: function(attrs, fields, feature, view) {...},
   *           symbolizer: { fillColor: "#...", rotation: function(attrs, fields) {...} },
   *           select: { ...선택 시 별도 스타일... } }]
   * 위에서부터 첫 일치 규칙만 적용한다. 미일치는 base 스타일 유지.
   * 선택 강조는 기본적으로 기존 노란색을 유지하며 select로만 변경한다.
   */
  function resolveSymbolizer(config, feature, intent, view) {
    config = resolveConfig(config, view);
    var profile = profiles[config.name] || {};
    var fields = profile.fields || {};
    var result = baseSymbolizer(config, feature, intent, fields);
    var attrs = feature && feature.attributes || {};
    var rules = profile.rules || [];
    for (var i = 0; i < rules.length; i++) {
      var rule = rules[i];
      if (rule.enabled === false || !rule.matches(attrs, fields, feature, view || "khoa")) continue;
      var overrides = (intent === "select" ? rule.select : rule.symbolizer) || {};
      Object.keys(overrides).forEach(function (key) {
        result[key] = typeof overrides[key] === "function"
          ? overrides[key](attrs, fields, feature, view || "khoa") : overrides[key];
      });
      break;
    }
    return result;
  }

  function createStyle(config, intent, view) {
    var profile = profiles[config.name] || {};
    var template = baseSymbolizer(resolveConfig(config, view), null, intent, profile.fields || {});
    // 조건부 속성에도 기본값이 필요하다. 회전은 북쪽 기준 0도.
    template.rotation = 0;
    (profile.rules || []).forEach(function (rule) {
      if (rule.enabled === false) return;
      var overrides = (intent === "select" ? rule.select : rule.symbolizer) || {};
      Object.keys(overrides).forEach(function (key) {
        if (!(key in template)) template[key] = OpenLayers.Feature.Vector.style["default"][key];
      });
    });
    var context = {};
    Object.keys(template).forEach(function (key) {
      var fallback = template[key];
      context[key] = function (feature) {
        var resolved = resolveSymbolizer(config, feature, intent, view);
        return key in resolved ? resolved[key] : fallback;
      };
      template[key] = "${" + key + "}";
    });
    return new OpenLayers.Style(template, { context: context });
  }

  function createStyleMap(config, view) {
    config = resolveConfig(config, view);
    return new OpenLayers.StyleMap({
      "default": createStyle(config, "default", view),
      "select": createStyle(config, "select", view)
    });
  }

  function getRenderers(config, view) {
    config = resolveConfig(config, view);
    var rules = (profiles[config.name] || {}).rules || [];
    var useSvg = !!config.forceSvg || !!config.externalGraphic ||
      (config.strokeDashstyle && config.strokeDashstyle !== "solid");
    // 향후 조건별 점선도 Canvas 실선으로 보이지 않도록 SVG를 사용한다.
    useSvg = useSvg || rules.some(function (rule) { return rule.enabled !== false; });
    return useSvg ? ["SVG", "VML", "Canvas"] : ["Canvas", "SVG", "VML"];
  }

  installSvgHatchSupport();

  return { profiles: profiles, mmsiColors: mmsiColors,
    resolveConfig: resolveConfig, resolveSymbolizer: resolveSymbolizer,
    createStyleMap: createStyleMap, getRenderers: getRenderers, colorByMmsi: colorByMmsi,
    surveyPointLegendKey: surveyPointLegendKey };
}());
