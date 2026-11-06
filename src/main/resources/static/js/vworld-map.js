/**
 * VWorld AIS 상세지도 전환 및 레이어 표출 JS
 *
 * - KHOA 메인 지도와 별도 VWorld 지도를 사용한다.
 * - VWorld 지도는 사용자가 "VWorld 상세" 버튼을 누르기 전까지 생성하지 않는다.
 * - VWorld 상세지도에는 AIS 원천 위치정보와 이 데이터로 생성한 항적만 올린다.
 */

var vworldMap = null;
var vworldLoaded = false;
var vworldLayers = {};

var vworldAisLoading = false;
var vworldAisSelectControl = null;
var vworldAisPopup = null;

/**
 * VWorld API 인증키
 */
var VWORLD_API_KEY = "EDA8DC40-6482-3660-A3EA-7B5DE5F41938";

/**
 * KHOA 기본지도와 VWorld 상세지도를 전환한다.
 */
function changeBaseMap(type) {
  if (typeof AisTrackQuery !== "undefined") {
    AisTrackQuery.dismissVesselPopup();
    AisTrackQuery.setView(type);
  }
  if (type === "khoa") {
    showMapElement("map", true);
    showMapElement("vworldMap", false);
    showMapElement("layerPanel", true);

    if (baseMap) {
      setTimeout(function () {
        baseMap.updateSize();
      }, 100);
    }

    return;
  }

  if (type === "vworld") {
    showMapElement("map", false);
    showMapElement("vworldMap", true);
    showMapElement("layerPanel", false);

    if (!vworldLoaded) {
      initVworldMap();

      setTimeout(function () {
        if (vworldMap) {
          vworldMap.updateSize();
        }
      }, 500);

      return;
    }

    setTimeout(function () {
      vworldMap.updateSize();
    }, 100);
  }
}

/**
 * 특정 DOM 요소 표시 여부를 변경한다.
 */
function showMapElement(id, visible) {
  var el = document.getElementById(id);

  if (el) {
    el.style.display = visible ? "block" : "none";
  }
}

/**
 * VWorld 상세지도 객체를 최초 1회 생성한다.
 */
function initVworldMap() {
  if (!VWORLD_API_KEY || VWORLD_API_KEY === "여기에_발급받은_VWORLD_키") {
    alert("VWorld API 인증키를 vworld-map.js에 먼저 설정해야 합니다.");
    return;
  }

  vworldLoaded = true;

  var projection3857 = new OpenLayers.Projection("EPSG:900913");
  var projection4326 = new OpenLayers.Projection("EPSG:4326");

  var vworldBaseLayer = new OpenLayers.Layer.XYZ(
    "VWorld Base",
    "https://api.vworld.kr/req/wmts/1.0.0/"
      + VWORLD_API_KEY
      + "/Base/${z}/${y}/${x}.png",
    {
      sphericalMercator: true,
      isBaseLayer: true,
      wrapDateLine: false,
      transitionEffect: null,
      numZoomLevels: 19
    }
  );

  vworldMap = new OpenLayers.Map("vworldMap", {
    projection: projection3857,
    displayProjection: projection4326,
    units: "m",
    numZoomLevels: 19,
    maxResolution: 156543.0339,
    controls: [],
    layers: [vworldBaseLayer],
    renderers: ["Canvas", "SVG", "VML"]
  });

  vworldMap.addControl(new OpenLayers.Control.Navigation({
    handleRightClicks: true,
    zoomWheelEnabled: true
  }));

  /* 최초 진입 시 한반도 전체가 보이도록 중앙 좌표와 축척을 설정한다. */
  var koreaCenter = OpenLayers.Layer.SphericalMercator.forwardMercator(
    127.5,
    36.2
  );

  vworldMap.setCenter(koreaCenter, 7);

  setTimeout(function () {
    vworldMap.updateSize();
    addVworldAisLayers();
  }, 300);
}

/**
 * AIS_POINT를 한 번 조회해 상세 조회에 필요한 레이어를 준비한다.
 * 최초 화면에는 선박별 최종 수신 위치만 표시하고, 원천 포인트는 숨긴다.
 * 항적은 최종 수신 위치에서 기간을 조회했을 때만 표시한다.
 */
function addVworldAisLayers() {
  if (!vworldMap) return;

  if (vworldLayers.AIS_POINT && vworldLayers.AIS_TRACK && vworldLayers.AIS_LATEST_POSITION) {
    applyVworldAisEntryVisibility();
    return;
  }

  if (vworldAisLoading) return;
  vworldAisLoading = true;

  fetch("/api/layers/AIS_POINT/features")
    .then(function (response) {
      if (!response.ok) {
        throw new Error("AIS 원천자료 요청 실패: " + response.status);
      }

      return response.json();
    })
    .then(function (geojsonData) {
      var geojsonFormat = new OpenLayers.Format.GeoJSON({
        externalProjection: new OpenLayers.Projection("EPSG:4326"),
        internalProjection: vworldMap.getProjectionObject()
      });

      var pointFeatures = geojsonFormat.read(geojsonData);

      if (!Array.isArray(pointFeatures)) {
        pointFeatures = pointFeatures ? [pointFeatures] : [];
      }

      var trackFeatures = buildAisTrackFeatures(pointFeatures, {
        title: "AIS 선박 항적",
        name: "AIS_TRACK"
      });

      var trackLayer = new OpenLayers.Layer.Vector("AIS 선박 항적", {
        renderers: MapStyleRules.getRenderers({ name: "AIS_TRACK" }, "vworld"),
        styleMap: MapStyleRules.createStyleMap({ name: "AIS_TRACK" }, "vworld")
      });

      var latestConfig = { name: "AIS_LATEST_POSITION", title: "AIS 선박 최종 수신 위치" };
      var latestFeatures = buildAisLatestPositionFeatures(pointFeatures, latestConfig);
      var latestLayer = new OpenLayers.Layer.Vector(latestConfig.title, {
        renderers: MapStyleRules.getRenderers(latestConfig, "vworld"),
        styleMap: MapStyleRules.createStyleMap(latestConfig, "vworld")
      });
      latestLayer.addFeatures(latestFeatures);

      var pointLayer = new OpenLayers.Layer.Vector("AIS 선박 위치정보", {
        renderers: MapStyleRules.getRenderers({ name: "AIS_POINT" }, "vworld"),
        styleMap: MapStyleRules.createStyleMap({ name: "AIS_POINT" }, "vworld")
      });

      if (trackFeatures.length > 0) {
        trackLayer.addFeatures(trackFeatures);
      }

      if (pointFeatures.length > 0) {
        pointLayer.addFeatures(pointFeatures);
      }

      /* 항적을 먼저 추가하고 포인트를 위에 표시한다. */
      vworldMap.addLayer(trackLayer);
      vworldMap.addLayer(pointLayer);
      vworldMap.addLayer(latestLayer);
      vworldLayers.AIS_TRACK = trackLayer;
      vworldLayers.AIS_POINT = pointLayer;
      vworldLayers.AIS_LATEST_POSITION = latestLayer;
      if (typeof AisTrackQuery !== "undefined") {
        AisTrackQuery.register("vworld", vworldMap, pointFeatures, trackLayer, latestLayer);
        installVworldAisSelection(latestLayer);
      }
      applyVworldAisEntryVisibility();

      console.log(
        "VWorld AIS 상세 레이어 추가 완료:",
        pointFeatures.length,
        "포인트 /",
        trackFeatures.length,
        "항적 /", latestFeatures.length, "최종 수신 위치"
      );
    })
    .catch(function (error) {
      console.error("VWorld AIS 상세 레이어 로딩 오류:", error);
      alert("VWorld 상세지도에 AIS 원천자료를 불러오지 못했습니다.");
    })
    .then(function () {
      vworldAisLoading = false;
    });
}

/** VWorld 최초/재진입 화면도 레이어 목록의 AIS 표시 상태를 그대로 따른다. */
function applyVworldAisEntryVisibility() {
  if (!vworldLayers.AIS_POINT || !vworldLayers.AIS_TRACK || !vworldLayers.AIS_LATEST_POSITION) return;

  var hasSelectedTrack = typeof AisTrackQuery !== "undefined" &&
    typeof AisTrackQuery.hasSelection === "function" && AisTrackQuery.hasSelection();

  vworldLayers.AIS_POINT.setVisibility(false);
  vworldLayers.AIS_TRACK.setVisibility(hasSelectedTrack);
  vworldLayers.AIS_LATEST_POSITION.setVisibility(layerCheckedState.AIS_LATEST_POSITION === true);

  if (typeof AisTrackQuery !== "undefined") AisTrackQuery.syncVisibility("vworld");
}

function closeVworldAisPopup() {
  if (typeof AisTrackQuery !== "undefined") AisTrackQuery.closeVesselPopup();
  if (vworldAisPopup) {
    vworldMap.removePopup(vworldAisPopup);
    vworldAisPopup.destroy();
    vworldAisPopup = null;
  }
}

/** 상세지도에서도 대표 선박을 클릭해 동일한 항적 조회 기능을 사용한다. */
function installVworldAisSelection(latestLayer) {
  if (vworldAisSelectControl) return;
  vworldAisSelectControl = new OpenLayers.Control.SelectFeature(latestLayer, {
    hover: false, multiple: false,
    onSelect: function (feature) {
      closeVworldAisPopup();
      if (AisTrackQuery.openVesselPopup(feature, "vworld")) return;
      vworldAisPopup = new OpenLayers.Popup.FramedCloud("vworldAisPopup",
        feature.geometry.getBounds().getCenterLonLat(), null,
        makePopupHtml(feature.attributes || {}, "vworld"), null, true,
        function () { vworldAisSelectControl.unselectAll(); });
      vworldMap.addPopup(vworldAisPopup);
    },
    onUnselect: closeVworldAisPopup
  });
  vworldMap.addControl(vworldAisSelectControl);
  vworldAisSelectControl.handlers.feature.stopDown = false;
  vworldAisSelectControl.handlers.feature.stopUp = false;
  vworldAisSelectControl.activate();
}

function syncVworldViewFromKhoa() {
  if (!baseMap || !vworldMap) return;

  var khoaCenter = baseMap.getCenter();
  var lonLat4326 = khoaCenter.clone().transform(
    baseMap.getProjectionObject(),
    new OpenLayers.Projection("EPSG:4326")
  );

  var vworldCenter = lonLat4326.transform(
    new OpenLayers.Projection("EPSG:4326"),
    vworldMap.getProjectionObject()
  );

  var khoaZoom = baseMap.getZoom();
  /* +6은 KHOA와 거의 같은 축척이므로 상세 확인을 위해 세 단계 더 확대한다. */
  var vworldZoom = Math.min(khoaZoom + 9, 18);

  vworldMap.setCenter(vworldCenter, vworldZoom);
}
