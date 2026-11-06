/**
 * 조사정보 레이어 설정 JS
 *
 * - 전략도면_조사정보.gpkg에서 교체한 점/선/면 레이어를 관리한다.
 * 
 */
var SURVEY_LAYERS = [
  {
    group: "조사정보",
    title: "해양과학조사현황(점)",
    name: "MSR_PERMIT_POINT",
    // 표현 규칙: map-style-rules.js의 MSR_PERMIT_POINT
    // 1:2,000,000 첫 화면에는 허가/동의 사업별 대표점만 표시한다.
    checked: true,
    zoomTo: false,
    type: "geojson",
    // QGIS 규칙과 동일하게 사업별 대표 위치만 지도에 표시한다.
    featureFilter: function (feature) {
      return Number(feature && feature.attributes && feature.attributes.is_repr) === 1;
    },
    legendCategory: MapStyleRules.surveyPointLegendKey,
    legendCategories: [
      { key: "permit_completed", label: "허가_조사완료",
        fillColor: "#00B050", strokeColor: "#00B050" },
      { key: "permit_ongoing", label: "허가_조사중",
        fillColor: "#00B050", strokeColor: "#FF1493" },
      { key: "permit_planned", label: "허가_조사예정",
        fillColor: "#00B050", strokeColor: "#FF8200" },
      { key: "consent_completed", label: "동의_조사완료",
        fillColor: "#0070C0", strokeColor: "#00B050" },
      { key: "consent_ongoing", label: "동의_조사중",
        fillColor: "#0070C0", strokeColor: "#FF1493" },
      { key: "consent_planned", label: "동의_조사예정",
        fillColor: "#0070C0", strokeColor: "#FF8200" }
    ],
    url: "/api/layers/MSR_PERMIT_POINT/features"
  },
  {
    group: "조사정보",
    title: "해양과학조사현황(전체점)",
    name: "MSR_PERMIT_POINT_ALL",
    // 대표점 24개를 포함한 원천 조사지점 1,592개 전체. 확대 확인용이라 기본 OFF.
    checked: false,
    zoomTo: false,
    type: "geojson",
    keepBelowLayer: "MSR_PERMIT_POINT",
    url: "/api/layers/MSR_PERMIT_POINT/features"
  },
  {
    group: "조사정보",
    title: "해양과학조사현황(선)",
    name: "MSR_PERMIT_LINE",
    // 표현 규칙: map-style-rules.js의 MSR_PERMIT_LINE
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/api/layers/MSR_PERMIT_LINE/features"
  },
  {
    group: "조사정보",
    title: "해양과학조사현황(면)",
    name: "MSR_PERMIT_AREA",
    // 표현 규칙: map-style-rules.js의 MSR_PERMIT_AREA
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/api/layers/MSR_PERMIT_AREA/features"
  }
];

/**
 * 조사정보 레이어 설정을 공통 레이어 목록에 등록한다.
 */
function initSurveyLayers() {
  registerLayerConfigs(SURVEY_LAYERS);
}
