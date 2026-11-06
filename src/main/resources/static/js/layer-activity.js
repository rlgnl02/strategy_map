/**
 * 활동정보 레이어 설정 JS
 *
 * - 활동정보 그룹에 속하는 레이어 목록을 정의한다.
 * - 해저케이블, 해양관측부이, 해양기상부이, 미승인 AIS 항적 등을 등록한다.
 * - 각 레이어 설정은 layer-common.js의 registerLayerConfigs()에 등록되어
 *   레이어 목록 생성, 지도 표출, 스타일 적용, 팝업 처리에 사용된다.
 */

var ACTIVITY_LAYERS = [
  // =========================
  // 활동정보 > 해저케이블
  // =========================
  {
    group: "활동정보",
    title: "해저케이블",
    name: "SUB_CBL_2025",
    // 최종 전략도면(안) 범례: 해저케이블(노랑 점선)
    color: "#F2E500",
    strokeColor: "#F2E500",
    strokeOpacity: 1,
    strokeDashstyle: "dash",
    strokeWidth: 2.5,
    fill: false,
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/api/layers/SUB_CBL_2025/features"
  },

  // =========================
  // 활동정보 > 해양관측부이
  // =========================
  {
    group: "활동정보",
    title: "해양관측부이",
    name: "OCEAN_BUOY",
    // 최종 전략도면(안) 범례: 관측·기상부이 공통 초록 마름모.
    color: "#23D93A",
    strokeColor: "#159528",
    strokeWidth: 1.5,
    strokeOpacity: 1,
    pointShape: "diamond",
    pointRadius: 6.5,
    pointFillOpacity: 1,
    checked: false,
    zoomTo: false,
    type: "geojson",
    keepBelowLayer: "AIS_LATEST_POSITION",
    url: "/api/layers/OCEAN_BUOY/features",
    externalLink: {
      url: "https://khoa.go.kr/oceangrid/koofs/kor/observation/obs_real.do",
      label: "국립해양조사원 해양관측정보 바로가기"
    }
  },

  // =========================
  // 활동정보 > 해양기상부이
  // =========================
  {
    group: "활동정보",
    title: "해양기상부이",
    name: "OCEAN_DATA_BUOY",
    // 최종 전략도면(안) 범례: 관측·기상부이 공통 초록 마름모.
    color: "#23D93A",
    strokeColor: "#159528",
    strokeWidth: 1.5,
    strokeOpacity: 1,
    pointShape: "diamond",
    pointRadius: 6.5,
    pointFillOpacity: 1,
    checked: false,
    zoomTo: false,
    type: "geojson",
    keepBelowLayer: "AIS_LATEST_POSITION",
    url: "/api/layers/OCEAN_DATA_BUOY/features",
    externalLink: {
      url: "https://www.weather.go.kr/w/weather/ocean/buoy-obs.do",
      label: "기상청 해양기상부이 바로가기"
    }
  },

  // =========================
  // 활동정보 > 실시간 AIS 원천자료 > AIS 원천 포인트
  // =========================
  {
    group: "활동정보",
    subGroup: "실시간 AIS 원천자료",
    title: "AIS 선박 위치정보",
    name: "AIS_POINT",
    // 표현 규칙: map-style-rules.js의 AIS_POINT
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/api/layers/AIS_POINT/features"
  },

  // =========================
  // 활동정보 > 실시간 AIS 원천자료 > AIS 선박 항적
  // =========================
  {
    group: "활동정보",
    subGroup: "실시간 AIS 원천자료",
    title: "AIS 선박 항적",
    name: "AIS_TRACK",
    // 표현 규칙: map-style-rules.js의 AIS_TRACK
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/api/layers/AIS_POINT/features",
    buildAisTracks: true
  },
  {
    group: "활동정보",
    subGroup: "실시간 AIS 원천자료",
    title: "AIS 선박 최종 수신 위치",
    name: "AIS_LATEST_POSITION",
    // 원천자료에서 MMSI별 최종 기록을 추출한다. 별도 DB 테이블 없음.
    // AIS는 1:250,000 상세 전략도면용이므로 첫 1:2,000,000 화면에서는 숨긴다.
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/api/layers/AIS_POINT/features",
    buildAisLatestPositions: true
  }
];

/**
 * 활동정보 레이어 설정을 공통 레이어 관리 객체에 등록한다.
 */
function initActivityLayers() {
  registerLayerConfigs(ACTIVITY_LAYERS);
}
