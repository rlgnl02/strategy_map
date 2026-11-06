/**
 * 해양영토 레이어 속성 필드명 한글 매핑 JS
 *
 * - 해양영토 계열 WFS/GeoJSON 속성 키를 팝업에서 보기 좋은 한글명으로 변환한다.
 * - layer-common.js의 registerFieldNameMap()에 등록되어 팝업 생성 시 사용된다.
 * - 실제 데이터 값은 바꾸지 않고, 화면에 표시되는 필드명만 변경한다.
 */

console.log("field-map-territory.js 로딩됨");

/**
 * 해양영토 레이어에서 사용하는 속성 키와 한글 표시명을 정의한다.
 */
var FIELD_NAME_MAP_TERRITORY = {

  // =========================
  // 공통
  // =========================
  objectid: "객체일련번호",
  objnum: "객체일련번호",
  obj_sn: "객체일련번호",

  ag_geom: "공간정보",

  layerTitle: "레이어",
  layerName: "레이어명",

  // =========================
  // 영해·접속수역 경계
  // TB_ZN_TRTSEA
  // =========================
  zone_nm: "구역명",
  rfrnc_info_no: "참조정보번호",
  rfrnc_info_scal: "참조정보축척",
  rfrnc_info_nm: "참조정보명",
  rel_rglt: "관계규정",
  rel_dept: "관계부서",
  zone_expln: "구역설명",
  id: "게시글 일련번호",
  ctgry_cd: "범주코드",
  rgn_cd: "지역코드",
  rgn_nm: "지역명",
  exmn_se: "조사구분",
  exmn_yr: "조사연도",
  exmn_inst: "조사기관",
  rel_img_path: "관련이미지경로",

  // =========================
  // 직선영해기선
  // VI_STSLNE_L
  // =========================
  pbinst: "기관코드",
  mnymd: "제작년월일",
  enclev: "해도레벨",
  enc_no: "전자해도번호",
  gubun: "객체특성코드",
  nation: "해당국가지정",
  inform: "영문기타정보",
  ninfom: "한글기타정보",
  ninform: "한글기타정보",
  scamin: "최소축척",
  lv: "레벨",

  // =========================
  // 한일중간수역
  // TL_HNINTZ_A
  // TL_HNINTZ_L
  // =========================
  inst_cd: "기관코드",
  fbctn_ym: "제작연월",
  korn_nm: "한글명",
  dfn_cn: "정의내용",
  law_nm: "법명",
  rfrnc_doc: "참조문서",
  rvsn_ymd: "개정일자",
  ancmnt_ymd: "고시일자",
  rel_dept_telno: "관계부서전화번호",

  // =========================
  // 한중과도수역
  // TL_GDSE_A
  // =========================
  fbctn_ymd: "제작일자",

  // =========================
  // 한중잠정조치수역
  // TL_HJPMMP_A
  // =========================
  // 동일 구조 사용
};

/**
 * 해양영토 필드명 매핑 정보를 공통 팝업 필드명 매핑 객체에 등록한다.
 */
registerFieldNameMap(FIELD_NAME_MAP_TERRITORY);

console.log("해양영토 필드맵 등록 완료:", FIELD_NAME_MAP);