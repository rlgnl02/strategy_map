/**
 * 행정정보/조사구역 레이어 속성 필드명 한글 매핑 JS
 *
 * - GeoJSON/WFS 속성 키를 팝업에서 보기 좋은 한글명으로 변환한다.
 * - layer-common.js의 registerFieldNameMap()에 등록되어 팝업 생성 시 사용된다.
 * - 실제 데이터 값은 바꾸지 않고, 화면에 표시되는 필드명만 변경한다.
 */

console.log("field-map-admin.js 로딩됨");

/**
 * 행정정보/조사구역 레이어에서 사용하는 속성 키와 한글 표시명을 정의한다.
 */
var FIELD_NAME_MAP_ADMIN = {

  // =========================
  // 공통
  // =========================
  layerTitle: "레이어",
  layerName: "레이어명",

  obj_sn: "객체일련번호",
  objectid: "객체일련번호",
  objnum: "객체일련번호",

  inst_cd: "기관코드",
  pbinst: "기관코드",

  fbctn_ymd: "제작일자",
  mnymd: "제작년월일",

  korn_nm: "한글명",
  data_korn_nm: "자료한글명",

  clsf_cd: "분류코드",
  clfde: "분류코드",

  dfn_cn: "정의내용",
  law_nm: "법명",
  dtl_clas_nm: "상세조항명",
  rfrnc_doc: "참조문서",

  rvsn_ymd: "개정일자",
  rvsn_yr: "개정연도",
  ancmt_ymd: "고시일자",

  rel_dept: "관계부서",
  rel_dept_telno: "관계부서전화번호",
  rfrnc_site: "참조사이트",
  rel_file_nm: "관계파일명",

  ag_geom: "공간정보",

  // =========================
  // 바다목장 / 어업자원보호수역 / 조업자제선 / 조업특정해역
  // =========================
  // obj_sn
  // inst_cd
  // fbctn_ymd
  // korn_nm
  // clsf_cd
  // dfn_cn
  // law_nm
  // dtl_clas_nm
  // rfrnc_doc
  // rvsn_ymd
  // ancmt_ymd
  // rel_dept
  // rel_dept_telno
  // rfrnc_site
  // ag_geom

  // =========================
  // 조업해역(자체)
  // =========================
  rfrnc_info_no: "참조정보번호",
  rfrnc_info_scal: "참조정보축척",
  rfrnc_info_nm: "참조정보명",
  rel_rglt: "관계규정",
  zone_nm: "구역명",
  zone_expln: "구역설명",
  zone_cdnt_vl: "구역좌표값",
  rel_img_path: "관계이미지경로",
  id: "게시글 일련번호",
  ctgry_cd: "범주코드",
  rgn_cd: "지역코드",
  rgn_nm: "지역명",
  addr: "주소",

  // =========================
  // 양식장(면) / 양식장(점)
  // =========================
  inddce_2: "사업구역코드2",
  inddce_3: "사업구역코드3",

  enclev: "해도레벨",
  enc_no: "전자해도번호",

  gubun: "객체특성코드",

  clfcde: "분류코드",
  catmfa: "시설종류",

  quaso: "측심특성",
  quasou: "측심특성",

  valsou: "측심값",
  veracc: "수직정확도",
  scamin: "최소축척",

  sordat: "자료생성일",
  sorind: "근본자료정보",

  lnam: "영문타격정보",
  nobjnm: "한글타격정보",

  // =========================
  // 어업의종류별조업금지구역
  // =========================
  // obj_sn
  // inst_cd
  // fbctn_ymd
  // korn_nm
  // dfn_cn
  // law_nm
  // dtl_clas_nm
  // rvsn_ymd
  // ancmt_ymd
  // rel_dept
  // rel_dept_telno
  // rel_file_nm
  // rfrnc_site
  // ag_geom

  // =========================
  // 어장정보
  // =========================
  admst_nm: "행정구역명",
  fids_se: "어업구분",
  fids_knd: "어업종류",
  fids_mthd: "어업방법",
  farm_knd: "양식종류",
  area: "면적",
  lcns_no: "면허번호",
  ycdnt: "Y좌표",
  xcdnt: "X좌표",
  rp_date: "원자료수집일",

  ctpv_cd: "시도코드",
  ctpv_nm: "시도명",
  sgg_cd: "시군구코드",
  sgg_nm: "시군구명",
  주소: "주소",

  // =========================
  // 군사구역·훈련해역 공통
  // =========================
  tnzone: "훈련구역",
  mnct_ref: "참조해도",
  mnct_scale_ref: "참조정보축척",
  mnct_nm: "참조정보명",
  relregltn: "관련규정",
  relgoag: "관련부서",
  reviyr: "개정년도",
  zone_crdnt: "관련좌표",
  mnct_no: "참조정보번호",
  cate_cd: "관련좌표",
  adr_cd: "행정구역 코드",
  adr_knm: "주소",
  adres: "주소",
  origin: "조사구분",
  oriyr: "조사년도",
  oriorg: "조사기관",

  crdnt: "위치",
  hight: "사용고도",
  efect_dttm: "발효일",
  zone_desc: "관련도면",

  // =========================
  // 해상훈련·사격구역
  // =========================
  layr_korn_nm: "레이어한글명",
  zone_dtl: "구역상세",
  trng_psblty_altt: "훈련가능고도",
  tkef_ymd_cn: "발효일자내용",
  exmn_se: "조사구분",
  exmn_yr: "조사연도",
  exmn_inst: "조사기관"
};

/**
 * 행정정보 필드명 매핑 정보를 공통 팝업 필드명 매핑 객체에 등록한다.
 */
registerFieldNameMap(FIELD_NAME_MAP_ADMIN);

console.log("행정정보 필드맵 등록 완료:", FIELD_NAME_MAP);