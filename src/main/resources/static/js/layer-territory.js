/**
 * 해양영토 레이어 설정 JS
 *
 * - 해양영토 그룹에 속하는 레이어 목록을 정의한다.
 * - 영해·접속수역 경계, 영해기점·기선, 한일/한중 수역,
 *   북방한계선, EEZ 경계 등을 관리한다.
 * - type/url이 없는 레이어는 KHOA WFS API로 조회한다.
 * - type: "geojson"과 url이 있는 레이어는 Spring API 또는 GeoJSON 경로로 조회한다.
 * - 각 레이어 설정은 layer-common.js의 registerLayerConfigs()에 등록되어
 *   레이어 목록 생성, 지도 표출, 스타일 적용, 팝업 처리에 사용된다.
 */

var TERRITORY_LAYERS = [
  {
    group: "해양영토",
    title: "영해·접속수역 경계",
    name: "TB_ZN_TRTSEA",
    // 최종 전략도면(안) 범례: 영해한계선(주황 실선)
    color: "#F47A24",
    strokeColor: "#F47A24",
    strokeOpacity: 1,
    strokeWidth: 4,
    fill: false,
    // 1:2,000,000 첫 화면의 핵심 해양영토 경계.
    checked: true,
    zoomTo: false
  },
  {
    group: "해양영토",
    title: "영해기점·기선",
    name: "VI_STSLNE_L",
    // 최종 전략도면(안) 범례: 영해기선(청록 실선)
    color: "#00C7C7",
    strokeColor: "#00C7C7",
    strokeOpacity: 1,
    strokeWidth: 4,
    strokeDashstyle: "solid",
    fill: false,
    // 1:2,000,000 첫 화면의 핵심 해양영토 기준선.
    checked: true,
    zoomTo: false
  },
  {
    group: "해양영토",
    title: "한일중간수역(면)",
    name: "TL_HNINTZ_A",
    // 최종 전략도면(안) 범례: 한·일 중간수역(빨강 외곽선, 무채움)
    color: "#EF493F",
    strokeColor: "#EF493F",
    strokeOpacity: 1,
    strokeWidth: 3,
    fill: false,
    fillOpacity: 0,
    checked: false,
    zoomTo: false
  },
  {
    group: "해양영토",
    title: "한일중간수역(선)",
    name: "TL_HNINTZ_L",
    color: "#EF493F",
    strokeColor: "#EF493F",
    strokeOpacity: 1,
    strokeWidth: 2,
    fill: false,
    checked: false,
    zoomTo: false
  },
  {
    group: "해양영토",
    title: "한중과도수역",
    name: "TL_GDSE_A",
    color: "#F49F5B",
    strokeColor: "#EA813D",
    strokeOpacity: 1,
    strokeWidth: 3,
    fillOpacity: 1,
    checked: false,
    zoomTo: false
  },
  {
    group: "해양영토",
    title: "한중잠정조치수역",
    name: "TL_HJPMMP_A",
    // 최종 전략도면(안) 범례: 한·중 잠정조치수역(연주황 외곽선, 무채움)
    color: "#FFB45B",
    strokeColor: "#FFB45B",
    strokeOpacity: 1,
    strokeWidth: 3,
    fill: false,
    fillOpacity: 0,
    checked: false,
    zoomTo: false
  },
  {
    group: "해양영토",
    title: "북방한계선",
    name: "NLL",
    color: "#222222",
    strokeColor: "#222222",
    strokeOpacity: 1,
    strokeWidth: 3,
    strokeDashstyle: "solid",
    // OpenLayers Canvas에서 MultiLineString이 누락되는 문제를 피해 SVG로 렌더링한다.
    forceSvg: true,
    // EEZ와 일부 구간이 겹치므로 NLL을 나중에 그려 검정 실선을 보존한다.
    renderOrder: 20,
    fill: false,
    checked: true,
    zoomTo: false,
    type: "geojson",
    url: "/api/layers/NLL/features"
  },
  {
    group: "해양영토",
    title: "EEZ 경계",
    name: "EEZ",
    // 최종 전략도면(안) 범례: EEZ(회색 실선)
    color: "#5F6B73",
    strokeColor: "#5F6B73",
    strokeOpacity: 1,
    strokeWidth: 3,
    strokeDashstyle: "solid",
    renderOrder: 10,
    fill: false,
    checked: true,
    zoomTo: false,
    type: "geojson",
    url: "/api/layers/EEZ/features"
  }
];

/**
 * 해양영토 레이어 설정을 공통 레이어 관리 객체에 등록한다.
 */
function initTerritoryLayers() {
  registerLayerConfigs(TERRITORY_LAYERS);
}
