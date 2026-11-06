/**
 * 지도 초기화 및 KHOA 기본 배경지도 생성을 담당하는 JS
 */

var baseMap;

var baseLayer;

var lastWheelZoomTime = 0;

var WHEEL_ZOOM_INTERVAL_MS = 400;


/**
 * KHOA 타일 좌표 계산 기준 범위
 *
 * 이 값은 타일 계산 기준이므로 변경하지 않는다.
 */
var KHOA_TILE_EXTENT = new OpenLayers.Bounds(

  -200000.0,

  -3015.4524155292,

  3803015.45241553,

  4000000.0

);


/**
 * KHOA 실제 정상 타일 제공 범위
 *
 * L06 기준으로 확인한 정상 타일 범위:
 * - x: 0 ~ 6
 * - y: 54 ~ 62
 *
 * maxExtent와는 별도로
 * 실제 사용자가 이동할 수 있는 범위만 제한한다.
 */
var KHOA_COVERAGE_EXTENT = new OpenLayers.Bounds(

  -200000.0,

  -1003769.314464,

  3302638.521088,

  3499623.069792

);


OpenLayers.IMAGE_RELOAD_ATTEMPTS = 3;

OpenLayers.Util.onImageLoadErrorColor = "transparent";


/**
 * 페이지 로딩 시 호출되는 최초 진입 함수
 */
function init() {

  initBaseMap();

}


/**
 * KHOA 기본 배경지도와 OpenLayers 지도 객체 생성
 */
function initBaseMap() {

  baseLayer = OtmsLayer;

  baseMap = new OpenLayers.Map("map", {

    projection: new OpenLayers.Projection("EPSG:5179"),

    displayProjection: new OpenLayers.Projection("EPSG:4326"),


    /**
     * KHOA 타일 좌표 계산 기준 범위
     */
    maxExtent: KHOA_TILE_EXTENT.clone(),


    /**
     * 실제 정상 타일 제공 범위
     *
     * 이 범위 밖으로는 이동하지 못하도록
     * OpenLayers 자체 기능으로 제한한다.
     */
    restrictedExtent: KHOA_COVERAGE_EXTENT.clone(),


    allOverlays: true,


    /**
     * KHOA 타일 해상도와 줌 단계 유지
     *
     * 개방해에서 확인한 zoom 1의 resolution도
     * 977.2986945로 동일하다.
     */
    maxResolution: 1954.597389,

    numZoomLevels: 5,

    transitionEffect: null,

    layers: [baseLayer],

    controls: []

  });


  /**
   * 초기 중심 및 줌 단계
   *
   * 개방해 사이트의 실제 초기 화면에서 확인한 값:
   * center     = [956498.5710969, 1819967.0629328]
   * zoom       = 1
   * resolution = 977.2986945
   */
  baseMap.setCenter(

    new OpenLayers.LonLat(
      956498.5710969,
      1819967.0629328
    ),

    1

  );


  /**
   * 지도 드래그 및 Navigation 설정
   *
   * OpenLayers 기본 휠 줌은 끄고
   * installControlledWheelZoom()에서 직접 제어한다.
   */
  baseMap.addControl(

    new OpenLayers.Control.Navigation({

      handleRightClicks: true,

      zoomWheelEnabled: false,

      dragPanOptions: {

        enableKinetic: false

      }

    })

  );


  /**
   * 휠 줌 제어
   */
  installControlledWheelZoom();


  /**
   * 해양영토 레이어 설정 등록
   */
  if (typeof initTerritoryLayers === "function") {

    initTerritoryLayers();

  }


  /**
   * 조사구역 및 행정정보 레이어 설정 등록
   */
  if (typeof initAdminLayers === "function") {

    initAdminLayers();

  }


  /**
   * 활동정보 레이어 설정 등록
   */
  if (typeof initActivityLayers === "function") {

    initActivityLayers();

  }


  /**
   * 조사정보 레이어 설정 등록
   */
  if (typeof initSurveyLayers === "function") {

    initSurveyLayers();

  }


  /**
   * 레이어 패널 생성 및 기본 레이어 로딩
   */
  initLayerPanel();


  /**
   * HTML 배치 완료 후 지도 크기 재계산
   */
  setTimeout(function () {

    baseMap.updateSize();

  }, 300);

}


/**
 * 휠 입력이 한 번에 여러 줌 단계로 누적되지 않도록 제한한다.
 *
 * 지정된 시간 동안 최초 입력 한 번만 반영하며
 * 한 번에 한 단계씩 확대·축소한다.
 */
function installControlledWheelZoom() {

  var mapElement = document.getElementById("map");

  if (!mapElement) return;


  mapElement.addEventListener(

    "wheel",

    function (event) {

      event.preventDefault();


      var currentTime = Date.now();


      if (

        currentTime - lastWheelZoomTime <

        WHEEL_ZOOM_INTERVAL_MS

      ) {

        return;

      }


      lastWheelZoomTime = currentTime;


      if (event.deltaY < 0) {

        baseMap.zoomIn();

      } else if (event.deltaY > 0) {

        baseMap.zoomOut();

      }

    },

    {

      passive: false

    }

  );

}


/**
 * 중간보고용 이미지 생성 시험 버튼 안내를 표시한다.
 * 실제 도엽 이미지 생성 기능이 연결되면 이 함수를 생성 요청으로 교체한다.
 */
var strategyImageNoticeTimer = null;

function showStrategyMapImageNotice() {

  var notice = document.getElementById("strategyImageNotice");

  if (!notice) return;

  notice.classList.add("is-visible");

  if (strategyImageNoticeTimer) {
    clearTimeout(strategyImageNoticeTimer);
  }

  strategyImageNoticeTimer = setTimeout(function () {
    notice.classList.remove("is-visible");
  }, 3000);

}
