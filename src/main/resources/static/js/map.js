var SERVICE_KEY = "45FF0DA36863FE5D975E63CB6";

var baseMap;
var baseLayer;
var encMap = null;
var encLoaded = false;

OpenLayers.IMAGE_RELOAD_ATTEMPTS = 3;
OpenLayers.Util.onImageLoadErrorColor = "transparent";

/**
 * OpenLayers 2.13.1 + 최신 Chrome passive wheel 이벤트 대응
 */
(function patchOpenLayersPassiveEvent() {
  if (!window.OpenLayers || !OpenLayers.Event) return;

  OpenLayers.Event.stop = function (evt, allowDefault) {
    if (!allowDefault) {
      try {
        if (evt.preventDefault) {
          evt.preventDefault();
        } else {
          evt.returnValue = false;
        }
      } catch (e) {}
    }

    try {
      if (evt.stopPropagation) {
        evt.stopPropagation();
      } else {
        evt.cancelBubble = true;
      }
    } catch (e) {}
  };

  OpenLayers.Event.preventDefault = function (evt) {
    try {
      if (evt.preventDefault) {
        evt.preventDefault();
      } else {
        evt.returnValue = false;
      }
    } catch (e) {}
  };
})();

function init() {
  initBaseMap();
}

function initBaseMap() {
  baseLayer = OtmsLayer;

  baseMap = new OpenLayers.Map("map", {
    projection: new OpenLayers.Projection("EPSG:5179"),
    displayProjection: new OpenLayers.Projection("EPSG:4326"),
    maxExtent: new OpenLayers.Bounds(
      -200000.0,
      -3015.4524155292,
      3803015.45241553,
      4000000.0
    ),
    restrictedExtent: new OpenLayers.Bounds(
      37953.1466,
      1126946.7253,
      2152527.8074,
      2873292.7040
    ),
    allOverlays: true,
    maxResolution: 1954.597389,
    numZoomLevels: 11,
    zoom: 2,
    minZoom: 0,
    transitionEffect: null,
    layers: [baseLayer],
    controls: []
  });

  baseMap.setCenter(new OpenLayers.LonLat(970000, 1780000), 1);

  baseMap.addControl(new OpenLayers.Control.Navigation({
    handleRightClicks: true,
    zoomWheelEnabled: true
  }));

  if (typeof initTerritoryLayers === "function") {
    initTerritoryLayers();
  }

  if (typeof initAdminLayers === "function") {
    initAdminLayers();
  }

  initLayerPanel();

  setTimeout(function () {
    baseMap.updateSize();
  }, 300);
}

function changeMap(type) {
  if (type === "base") {
    showElement("map", true);
    showElement("encMap", false);

    if (baseMap) {
      setTimeout(function () {
        baseMap.updateSize();
      }, 100);
    }

    return;
  }

  if (type === "enc") {
    showElement("map", false);
    showElement("encMap", true);

    if (!encLoaded) {
      initEncMap();
    } else {
      setTimeout(function () {
        encMap.updateSize();
      }, 300);
    }
  }
}

function showElement(id, visible) {
  var el = document.getElementById(id);
  if (el) el.style.display = visible ? "block" : "none";
}

function initEncMap() {
  encLoaded = true;

  var script = document.createElement("script");

  script.src =
    "http://www.khoa.go.kr/oceanmap/BASEMAP_ENC573857/otmsVectormapApi.do?ServiceKey="
    + SERVICE_KEY
    + "&version=2";

  script.onload = function () {
    var vectorUrl = getVectorMapUrl();

    if (!vectorUrl) {
      alert("전자해도 vectorMapUrl 변수를 찾지 못했습니다.");
      return;
    }

    encMap = new ol.Map({
      target: "encMap",
      layers: [
        new ol.layer.Tile({
          source: new ol.source.TileWMS({
            url: vectorUrl,
            params: {
              LAYERS: "BASEMAP",
              FORMAT: "image/png",
              VERSION: "1.1.1",
              TILED: true
            },
            serverType: "mapserver"
          })
        })
      ],
      view: new ol.View({
        projection: "EPSG:3857",
        center: ol.proj.fromLonLat([127.8, 36.2]),
        zoom: 7
      })
    });

    setTimeout(function () {
      encMap.updateSize();
      encMap.getView().setCenter(ol.proj.fromLonLat([127.8, 36.2]));
      encMap.getView().setZoom(7);
    }, 500);
  };

  script.onerror = function () {
    alert("전자해도 API 스크립트를 불러오지 못했습니다.");
  };

  document.body.appendChild(script);
}

function getVectorMapUrl() {
  return window.vectorMapUrl ||
         window._vectorMapUrl ||
         window.vectorMapUrl1 ||
         window._vectorMapUrl1 ||
         null;
}