/** AIS 항적 조회: 기존 AIS_TRACK 내용을 교체하며 원천/최종 위치는 변경하지 않는다. */
var AisTrackQuery = (function () {
  "use strict";
  var contexts = {};
  var filter = null;
  var activeView = "khoa";
  var pendingKhoa = null;
  var requestId = 0;
  var popupView = "khoa";
  var trackConfig = { name: "AIS_TRACK", title: "AIS 선박 항적" };

  function context(view) {
    return contexts[view] || (contexts[view] = {
      points: null, map: null, layer: null, positions: null, markers: null, latest: null
    });
  }
  function validPoint(feature) {
    var a = feature && feature.attributes || {};
    var g = feature && feature.geometry;
    return /^\d{9}$/.test(String(a.mmsi || "").trim()) && isFinite(aisReceivedTimeValue(a.recv_time)) &&
      g && g.CLASS_NAME === "OpenLayers.Geometry.Point" && isFinite(g.x) && isFinite(g.y);
  }
  function filteredPoints(points, selection) {
    return (points || []).filter(function (f) {
      if (!validPoint(f)) return false;
      if (!selection) return true;
      var a = f.attributes;
      var day = a.recv_time.trim().substring(0, 10);
      return String(a.mmsi).trim() === selection.mmsi && day >= selection.from && day <= selection.to;
    }).sort(function (a, b) {
      return aisReceivedTimeValue(a.attributes.recv_time) - aisReceivedTimeValue(b.attributes.recv_time) ||
        String(a.attributes.fid || "").localeCompare(String(b.attributes.fid || ""));
    });
  }
  function shortDate(value) {
    var date = String(value || "").substring(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.substring(5).replace("-", "/") : date;
  }
  function makeEndpoints(tracks, points) {
    tracks = tracks || [];
    points = points || [];
    // 사용자는 조회 기간 전체를 한 선박의 이동으로 인식해야 한다.
    // 날짜마다 시작/끝을 반복하지 않고 전체 출발·최종 위치만 강조한다.
    if (!tracks.length) {
      return points.length === 1 ? [new OpenLayers.Feature.Vector(points[0].geometry.clone(), {
        endpoint_kind: "final", endpoint_label: "수신 위치",
        recv_time: points[0].attributes.recv_time, mmsi: points[0].attributes.mmsi,
        heading: points[0].attributes.heading, vessel_name: points[0].attributes.vessel_name
      })] : [];
    }
    var first = points[0];
    var last = points[points.length - 1];
    var endpoints = [new OpenLayers.Feature.Vector(first.geometry.clone(), {
      endpoint_kind: "start", endpoint_label: "출발",
      recv_time: first.attributes.recv_time, mmsi: first.attributes.mmsi,
      heading: first.attributes.heading, vessel_name: first.attributes.vessel_name
    })];
    // 날짜가 바뀐 첫 수신점만 작게 표시해 주간 이동의 흐름을 보조한다.
    var previousDay = String(first.attributes.recv_time).substring(0, 10);
    var transitions = [];
    points.slice(1, -1).forEach(function (point) {
      var day = String(point.attributes.recv_time).substring(0, 10);
      if (day === previousDay) return;
      transitions.push(point);
      previousDay = day;
    });
    // 긴 조회기간에서도 지도 라벨은 최대 3개만 균등하게 남긴다.
    if (transitions.length > 3) {
      transitions = [transitions[0], transitions[Math.round((transitions.length - 1) / 2)], transitions[transitions.length - 1]];
    }
    transitions.forEach(function (point) {
      var day = String(point.attributes.recv_time).substring(0, 10);
      endpoints.push(new OpenLayers.Feature.Vector(point.geometry.clone(), {
        endpoint_kind: "day", endpoint_label: shortDate(day),
        recv_time: point.attributes.recv_time, mmsi: point.attributes.mmsi,
        heading: point.attributes.heading, vessel_name: point.attributes.vessel_name
      }));
    });
    endpoints.push(new OpenLayers.Feature.Vector(last.geometry.clone(), {
      endpoint_kind: "final", endpoint_label: "최종 위치",
      recv_time: last.attributes.recv_time, mmsi: last.attributes.mmsi,
      heading: last.attributes.heading, vessel_name: last.attributes.vessel_name
    }));
    return endpoints;
  }
  function makeTrackPositions(points) {
    // 선은 모든 수신점을 사용하되 방향 아이콘은 최대 60개로 줄여 항적을 가리지 않는다.
    var middle = points.slice(1, -1);
    var step = Math.max(1, Math.ceil(middle.length / 60));
    return middle.filter(function (point, index) { return index % step === 0; }).map(function (point) {
      var attrs = {};
      Object.keys(point.attributes || {}).forEach(function (key) { attrs[key] = point.attributes[key]; });
      attrs.layerCode = "AIS_TRACK_POSITION";
      attrs.layerName = "선택 항적 수신 위치";
      return new OpenLayers.Feature.Vector(point.geometry.clone(), attrs);
    });
  }
  function remember(view, points) {
    context(view).points = Array.isArray(points) ? points.slice() : (points ? [points] : []);
  }
  function setTrackChecked(checked) {
    layerCheckedState.AIS_TRACK = checked;
    var input = document.querySelector("input[data-layer='AIS_TRACK']");
    if (input) input.checked = checked;
  }
  function clearSelection(view) {
    if (view === "khoa") {
      if (selectControl) selectControl.unselectAll();
      closeCurrentPopup();
    } else if (typeof closeVworldAisPopup === "function") {
      if (vworldAisSelectControl) vworldAisSelectControl.unselectAll();
      closeVworldAisPopup();
    }
  }
  function paint(view) {
    var c = context(view);
    if (!c.layer || !c.points) return;
    clearSelection(view);
    var points = filteredPoints(c.points, filter);
    var tracks = buildAisTrackFeatures(points, trackConfig);
    c.layer.destroyFeatures();
    c.layer.addFeatures(tracks);
    if (c.positions) c.positions.destroyFeatures();
    if (c.markers) c.markers.destroyFeatures();
    if (filter && points.length) {
      if (!c.positions) {
        var positionConfig = { name: "AIS_TRACK_POSITION" };
        c.positions = new OpenLayers.Layer.Vector("선택 항적 수신 위치", {
          renderers: MapStyleRules.getRenderers(positionConfig, view),
          styleMap: MapStyleRules.createStyleMap(positionConfig, view)
        });
        c.positions.isHelperLayer = true;
        c.positions.isTrackPositionLayer = true;
        c.map.addLayer(c.positions);
      }
      c.positions.addFeatures(makeTrackPositions(points));
      c.map.setLayerIndex(c.positions, c.map.layers.length - 1);
      if (!c.markers) {
        var markerConfig = { name: "AIS_TRACK_ENDPOINTS" };
        c.markers = new OpenLayers.Layer.Vector("선택 항적 주요 위치", {
          renderers: MapStyleRules.getRenderers(markerConfig, view),
          styleMap: MapStyleRules.createStyleMap(markerConfig, view)
        });
        c.markers.isHelperLayer = true;
        c.map.addLayer(c.markers);
      }
      c.markers.addFeatures(makeEndpoints(tracks, points));
      c.map.setLayerIndex(c.markers, c.map.layers.length - 1);
    }
    c.pointCount = points.length;
    c.firstTime = points.length ? points[0].attributes.recv_time : "";
    c.lastTime = points.length ? points[points.length - 1].attributes.recv_time : "";
    if (view === "khoa") {
      updateLayerCount("AIS_TRACK", tracks.length);
      refreshSelectControl();
    }
    syncVisibility(view);
  }
  function register(view, map, points, layer, latestLayer) {
    remember(view, points);
    var c = context(view);
    c.map = map;
    c.layer = layer;
    c.latest = latestLayer || c.latest;
    paint(view);
  }
  function latestLayer(view) {
    var c = context(view);
    if (c.latest) return c.latest;
    if (view === "khoa" && typeof khoaLayers !== "undefined") c.latest = khoaLayers.AIS_LATEST_POSITION;
    if (view === "vworld" && typeof vworldLayers !== "undefined") c.latest = vworldLayers.AIS_LATEST_POSITION;
    return c.latest;
  }
  function syncVisibility(view) {
    var c = context(view);
    if (c.positions) c.positions.setVisibility(!!filter && !!c.layer && c.layer.getVisibility());
    if (c.markers) c.markers.setVisibility(!!filter && !!c.layer && c.layer.getVisibility());
    var latest = latestLayer(view);
    if (latest) latest.setVisibility(filter ? false : layerCheckedState.AIS_LATEST_POSITION === true);
    updateStatus();
  }
  function updateStatus(message) {
    var panel = document.getElementById("aisTrackQueryStatus");
    var text = document.getElementById("aisTrackQueryText");
    if (!panel || !text) return;
    panel.hidden = !filter && !message;
    if (message) { text.textContent = message; return; }
    if (!filter) { text.textContent = ""; return; }
    var c = context(activeView);
    var count = c.layer ? c.layer.features.length : 0;
    text.textContent = (filter.vesselName || filter.mmsi) + " (MMSI " + filter.mmsi + ") · " +
      filter.from + " ~ " + filter.to + " · " + (c.layer ? "수신 " + c.pointCount + "건" : "로딩 대기") +
      (c.layer && !c.layer.getVisibility() ? " (항적 레이어 OFF)" : "") +
      (c.layer && !c.pointCount ? " — 해당 기간 수신 자료 없음" : "") +
      (c.pointCount && !count ? " — 일자별 2개 미만으로 선 생성 불가" : "") +
      (c.pointCount ? "\n최초 " + c.firstTime + " · 최종 " + c.lastTime : "");
  }
  function zoomToSelection(view) {
    var c = context(view);
    if (!c.map || !c.layer || !c.layer.features.length || typeof c.layer.getDataExtent !== "function") return;
    var bounds = c.layer.getDataExtent();
    if (bounds && typeof c.map.zoomToExtent === "function") c.map.zoomToExtent(bounds);
  }
  function ensureKhoa() {
    var c = context("khoa");
    if (c.layer) return Promise.resolve(c);
    if (pendingKhoa) return pendingKhoa;
    var load = c.points ? Promise.resolve(c.points) : fetch("/api/layers/AIS_POINT/features")
      .then(function (response) {
        if (!response.ok) throw new Error("AIS 조회 실패: " + response.status);
        return response.json();
      }).then(function (data) {
        var format = new OpenLayers.Format.GeoJSON({ externalProjection: new OpenLayers.Projection("EPSG:4326"),
          internalProjection: baseMap.getProjectionObject() });
        return format.read(data);
      });
    pendingKhoa = load.then(function (points) {
      remember("khoa", points);
      c.map = baseMap;
      c.layer = khoaLayers.AIS_TRACK || createVectorLayer(trackConfig.title, "#FF9800", trackConfig);
      if (!khoaLayers.AIS_TRACK) { baseMap.addLayer(c.layer); khoaLayers.AIS_TRACK = c.layer; }
      c.layer.setVisibility(layerCheckedState.AIS_TRACK === true);
      pendingKhoa = null;
      return c;
    }, function (error) { pendingKhoa = null; throw error; });
    return pendingKhoa;
  }
  function showKhoaTracks() {
    return ensureKhoa().then(function (c) {
      c.layer.setVisibility(layerCheckedState.AIS_TRACK === true);
      paint("khoa");
    }).catch(function (error) {
      setTrackChecked(false);
      updateStatus("항적을 불러오지 못했습니다. 다시 체크해 주세요.");
      console.error(error);
    });
  }
  function validDate(value) {
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && isFinite(aisReceivedTimeValue(value + " 00:00:00"));
  }
  function select(selection, view) {
    if (!/^\d{9}$/.test(selection.mmsi) || !validDate(selection.from) || !validDate(selection.to) || selection.from > selection.to) {
      return Promise.reject(new Error("시작일과 종료일을 올바르게 선택해 주세요."));
    }
    var id = ++requestId;
    activeView = view || "khoa";
    setTrackChecked(true);
    return ensureKhoa().then(function () {
      if (id !== requestId) return;
      filter = Object.assign({}, selection);
      Object.keys(contexts).forEach(function (key) {
        var c = contexts[key];
        if (c.layer) { c.layer.setVisibility(key === "khoa" ? layerCheckedState.AIS_TRACK === true : true); paint(key); }
      });
      zoomToSelection(activeView);
    });
  }
  function reset() {
    ++requestId;
    filter = null;
    setTrackChecked(true);
    return ensureKhoa().then(function () {
      Object.keys(contexts).forEach(function (key) {
        var c = contexts[key];
        if (c.layer) {
          c.layer.setVisibility(key === "khoa" ? layerCheckedState.AIS_TRACK === true : false);
          paint(key);
        }
      });
      updateStatus();
    }).catch(function (error) { updateStatus("전체 항적 조회 실패: " + error.message); });
  }
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function popupHtml(attrs, view) {
    if (attrs.layerCode !== "AIS_LATEST_POSITION") return "";
    view = view === "vworld" ? "vworld" : "khoa";
    var mmsi = String(attrs.mmsi || "").trim();
    if (!/^\d{9}$/.test(mmsi)) return "";
    var points = filteredPoints(context(view).points, null).filter(function (f) { return String(f.attributes.mmsi).trim() === mmsi; });
    var dates = points.map(function (f) { return f.attributes.recv_time.trim().substring(0, 10); }).sort();
    var from = dates[0] || String(attrs.recv_time).substring(0, 10);
    var to = dates[dates.length - 1] || from;
    var selected = filter && filter.mmsi === mmsi ? filter : { from: from, to: to };
    return '<form class="ais-track-query" data-mmsi="' + mmsi + '" data-view="' + view +
      '" data-vessel="' + escapeHtml(attrs.vessel_name) + '" onsubmit="return AisTrackQuery.submit(this)">' +
      '<h3>선박 항적 조회</h3><div class="ais-vessel-summary"><strong>' + escapeHtml(attrs.vessel_name || mmsi) + '</strong>' +
      '<span>MMSI ' + mmsi + '</span><span>최종 수신 ' + escapeHtml(attrs.recv_time) + '</span></div>' +
      '<p class="ais-query-guide">이 선박의 이동경로를 확인할 기간을 선택하세요.</p>' +
      '<div class="ais-date-range"><label>시작일<input type="date" name="from" required min="' + escapeHtml(from) +
      '" max="' + escapeHtml(to) + '" value="' + escapeHtml(selected.from) +
      '"></label><label>종료일<input type="date" name="to" required min="' + escapeHtml(from) +
      '" max="' + escapeHtml(to) + '" value="' + escapeHtml(selected.to) + '"></label></div>' +
      '<small class="ais-available-range">조회 가능: ' + escapeHtml(from) + ' ~ ' + escapeHtml(to) + '</small>' +
      '<div class="ais-query-actions"><button type="submit">선택 기간 항적 보기</button></div>' +
      '<small class="ais-query-help">항적 조회 시 이동경로로 지도가 확대됩니다.<br>출발·최종 위치를 강조하고 날짜 변경 지점은 작게 표시합니다.</small>' +
      '<p class="ais-query-error" role="alert"></p></form>';
  }
  function submit(form) {
    var error = form.querySelector(".ais-query-error");
    var button = form.querySelector("button[type='submit']");
    error.textContent = "";
    button.disabled = true;
    select({ mmsi: form.getAttribute("data-mmsi"), vesselName: form.getAttribute("data-vessel"),
      from: form.elements.from.value, to: form.elements.to.value }, form.getAttribute("data-view"))
      .catch(function (e) { error.textContent = e.message; button.disabled = false; });
    return false;
  }
  function setView(view) { activeView = view; updateStatus(); }
  function hasSelection() { return !!filter; }
  // 큰 기간 조회창은 지도 경계/이동 제한과 무관하게 화면 안에서 읽을 수 있게 배치한다.
  function openVesselPopup(feature, view) {
    if (!feature || feature.attributes.layerCode !== "AIS_LATEST_POSITION") return false;
    var panel = document.getElementById("aisVesselQueryPopup");
    var body = document.getElementById("aisVesselQueryBody");
    if (!panel || !body) return false;
    popupView = view || "khoa";
    body.innerHTML = makePopupHtml(feature.attributes, popupView);
    panel.hidden = false;
    return true;
  }
  function closeVesselPopup() {
    var panel = document.getElementById("aisVesselQueryPopup");
    var body = document.getElementById("aisVesselQueryBody");
    if (panel) panel.hidden = true;
    if (body) body.innerHTML = "";
  }
  function dismissVesselPopup() {
    var panel = document.getElementById("aisVesselQueryPopup");
    if (!panel || panel.hidden) return;
    closeVesselPopup();
    if (popupView === "khoa" && selectControl) selectControl.unselectAll();
    if (popupView === "vworld" && typeof vworldAisSelectControl !== "undefined" && vworldAisSelectControl) vworldAisSelectControl.unselectAll();
  }
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") dismissVesselPopup();
  });
  return { remember: remember, register: register, showKhoaTracks: showKhoaTracks,
    syncVisibility: syncVisibility, setView: setView, popupHtml: popupHtml, submit: submit,
    select: select, reset: reset, filteredPoints: filteredPoints,
    makeEndpoints: makeEndpoints, makeTrackPositions: makeTrackPositions,
    hasSelection: hasSelection, openVesselPopup: openVesselPopup,
    closeVesselPopup: closeVesselPopup, dismissVesselPopup: dismissVesselPopup };
}());
