var ADMIN_LAYERS = [
  // =========================
  // 행정정보 > 군사구역·훈련해역
  // =========================
  {
    group: "행정정보",
    subGroup: "군사구역·훈련해역",
    title: "공군훈련구역",
    name: "VI_ZN_SEATNAF",
    color: "#1E88E5",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "군사구역·훈련해역",
    title: "국방과학연구소 훈련구역",
    name: "VI_ZN_SEATNGC",
    color: "#8E24AA",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "군사구역·훈련해역",
    title: "육군훈련구역",
    name: "VI_ZN_SEATNAR",
    color: "#43A047",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "군사구역·훈련해역",
    title: "해군훈련구역",
    name: "VI_ZN_SEATNNV",
    color: "#00ACC1",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "군사구역·훈련해역",
    title: "해상훈련·사격구역",
    name: "TB_ZN_SEATN",
    color: "#E53935",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "군사구역·훈련해역",
    title: "해양경찰청 훈련구역",
    name: "VI_ZN_SEATNCG",
    color: "#FB8C00",
    checked: false,
    zoomTo: false
  },

  // =========================
  // 행정정보 > 점용·사용허가 검토구역 > 어업·양식
  // =========================
  {
    group: "행정정보",
    subGroup: "점용·사용허가 검토구역",
    middleGroup: "어업·양식",
    title: "바다목장",
    name: "TL_BDMJ_P",
    color: "#2E7D32",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "점용·사용허가 검토구역",
    middleGroup: "어업·양식",
    title: "어업자원보호수역",
    name: "TB_ZN_FRRSR",
    color: "#388E3C",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "점용·사용허가 검토구역",
    middleGroup: "어업·양식",
    title: "조업자제선",
    name: "TL_FISREFL_L",
    color: "#66BB6A",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "점용·사용허가 검토구역",
    middleGroup: "어업·양식",
    title: "조업특정해역",
    name: "TL_FSHSPA_A",
    color: "#81C784",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "점용·사용허가 검토구역",
    middleGroup: "어업·양식",
    title: "조업해역(자제)",
    name: "TB_ZN_FSHOPR",
    color: "#A5D6A7",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "점용·사용허가 검토구역",
    middleGroup: "어업·양식",
    title: "양식장(면)",
    name: "VI_MARCUL_A",
    color: "#00897B",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "점용·사용허가 검토구역",
    middleGroup: "어업·양식",
    title: "양식장(점)",
    name: "VI_MARCUL_P",
    color: "#26A69A",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "점용·사용허가 검토구역",
    middleGroup: "어업·양식",
    title: "어업의종류별조업금지구역",
    name: "TL_PRHFZBTOF_L",
    color: "#00695C",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "점용·사용허가 검토구역",
    middleGroup: "어업·양식",
    title: "어장정보(23년)",
    name: "TL_DIST_FSHFRM",
    color: "#004D40",
    checked: false,
    zoomTo: false
  },

  // =========================
  // 행정정보 > 점용·사용허가 검토구역 > 이용제한
  // =========================
  {
    group: "행정정보",
    subGroup: "점용·사용허가 검토구역",
    middleGroup: "이용제한",
    title: "낚시금지구역",
    name: "TL_RESARE_ENS",
    color: "#F57C00",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "점용·사용허가 검토구역",
    middleGroup: "이용제한",
    title: "수상레저활동금지구역",
    name: "TL_WLAPRHA_A",
    color: "#FFA726",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "점용·사용허가 검토구역",
    middleGroup: "이용제한",
    title: "정박금지(투묘금지)",
    name: "TL_RESARE_AP",
    color: "#E64A19",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "점용·사용허가 검토구역",
    middleGroup: "이용제한",
    title: "진입금지",
    name: "TL_RESARE_EN",
    color: "#C62828",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "점용·사용허가 검토구역",
    middleGroup: "이용제한",
    title: "진입제한",
    name: "TL_RESARE_ER",
    color: "#AD1457",
    checked: false,
    zoomTo: false
  },

  // =========================
  // 행정정보 > 점용·사용허가 검토구역 > 항행관리
  // =========================
  {
    group: "행정정보",
    subGroup: "점용·사용허가 검토구역",
    middleGroup: "항행관리",
    title: "속도제한구역",
    name: "ML_RESARE_RESTRN_27_A",
    color: "#FB8C00",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "점용·사용허가 검토구역",
    middleGroup: "항행관리",
    title: "유조선통항금지해역",
    name: "TB_ZN_OKR",
    color: "#D84315",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "점용·사용허가 검토구역",
    middleGroup: "항행관리",
    title: "주의경계해역",
    name: "TL_SWYWRN_A",
    color: "#EF6C00",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "점용·사용허가 검토구역",
    middleGroup: "항행관리",
    title: "중국측기선저인망금지선",
    name: "TL_JGGISUN_L",
    color: "#BF360C",
    checked: false,
    zoomTo: false
  },
  {
    group: "행정정보",
    subGroup: "해상풍력",
    title: "해상풍력 개발구역",
    name: "WIND_FARM_AREA",
    color: "#00BCD4",
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/data/해상풍력사업구역.geojson"
  },
  // =========================
  // 행정정보 > 해양보호구역
  // =========================
  {
    group: "행정정보",
    subGroup: "해양보호구역",
    title: "생태경관보전지역",
    name: "MPA_ECO_LANDSCAPE",
    color: "#2E7D32",
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/data/생태경관보전지역.geojson"
  },
  {
    group: "행정정보",
    subGroup: "해양보호구역",
    title: "수산자원보호구역",
    name: "MPA_FISH_RESOURCE",
    color: "#388E3C",
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/data/수산자원보호구역.geojson"
  },
  {
    group: "행정정보",
    subGroup: "해양보호구역",
    title: "습지보호지역",
    name: "MPA_WETLAND",
    color: "#43A047",
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/data/습지보호구역.geojson"
  },
  {
    group: "행정정보",
    subGroup: "해양보호구역",
    title: "특별관리해역",
    name: "MPA_SPECIAL",
    color: "#66BB6A",
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/data/특별관리해역.geojson"
  },
  {
    group: "행정정보",
    subGroup: "해양보호구역",
    title: "해양생태계보호구역",
    name: "MPA_MARINE_ECO",
    color: "#00897B",
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/data/해양생태계보호구역.geojson"
  },
  {
    group: "행정정보",
    subGroup: "해양보호구역",
    title: "해양경관보호구역",
    name: "MPA_MARINE_LANDSCAPE",
    color: "#26A69A",
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/data/해양경관보호구역.geojson"
  },
  {
    group: "행정정보",
    subGroup: "해양보호구역",
    title: "해양생물보호구역",
    name: "MPA_MARINE_BIO",
    color: "#00695C",
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/data/해양생물보호구역.geojson"
  },
  {
    group: "행정정보",
    subGroup: "해양보호구역",
    title: "환경보전해역",
    name: "MPA_ENV_CONSERVATION",
    color: "#81C784",
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/data/환경보전해역.geojson"
  },
  {
	group: "행정정보",
	    subGroup: "해양용도구역",
	    title: "골재광물자원개발구역",
	    name: "PRPOS_AGGREGATE_RESOURCE",
	    color: "#81C784",
	    checked: false,
	    zoomTo: false,
	    type: "geojson",
	    url: "/data/골재광물자원개발구역.geojson"
  },
  {
    group: "행정정보",
    subGroup: "해양용도구역",
    title: "어업활동보호구역",
    name: "PRPOS_FISHERY",
    color: "#4CAF50",
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/data/어업활동보호구역.geojson"
  },
  {
    group: "행정정보",
    subGroup: "해양용도구역",
    title: "골재광물자원개발구역",
    name: "PRPOS_AGGREGATE_RESOURCE",
    color: "#FFC107",
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/data/골재광물자원개발구역.geojson"
  },
  {
    group: "행정정보",
    subGroup: "해양용도구역",
    title: "에너지개발구역",
    name: "PRPOS_ENERGY",
    color: "#FF9800",
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/data/에너지개발구역.geojson"
  },
  {
    group: "행정정보",
    subGroup: "해양용도구역",
    title: "해양관광구역",
    name: "PRPOS_TOURISM",
    color: "#00BCD4",
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/data/해양관광구역.geojson"
  },
  {
    group: "행정정보",
    subGroup: "해양용도구역",
    title: "환경생태계관리구역",
    name: "PRPOS_ECOLOGY",
    color: "#8BC34A",
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/data/환경생태계관리구역.geojson"
  },
  {
    group: "행정정보",
    subGroup: "해양용도구역",
    title: "연구교육보전구역",
    name: "PRPOS_RESEARCH",
    color: "#3F51B5",
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/data/연구교육보전구역.geojson"
  },
  {
    group: "행정정보",
    subGroup: "해양용도구역",
    title: "항만·항행구역",
    name: "PRPOS_PORT",
    color: "#795548",
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/data/항만항행구역.geojson"
  },
  {
    group: "행정정보",
    subGroup: "해양용도구역",
    title: "군사활동구역",
    name: "PRPOS_MILITARY",
    color: "#F44336",
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/data/군사활동구역.geojson"
  },
  {
    group: "행정정보",
    subGroup: "해양용도구역",
    title: "안전관리구역",
    name: "PRPOS_SAFETY",
    color: "#9C27B0",
    checked: false,
    zoomTo: false,
    type: "geojson",
    url: "/data/안전관리구역.geojson"
  }
];

function initAdminLayers() {
  registerLayerConfigs(ADMIN_LAYERS);
}