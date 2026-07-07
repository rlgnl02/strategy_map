var TERRITORY_LAYERS = [
  {
    group: "해양영토",
    title: "영해·접속수역 경계",
    name: "TB_ZN_TRTSEA",
    color: "#ff0000",
    checked: true,
    zoomTo: true
  },
  {
    group: "해양영토",
    title: "영해기점·기선",
    name: "VI_STSLNE_L",
    color: "#0066ff",
    checked: false,
    zoomTo: false
  },
  {
    group: "해양영토",
    title: "한일중간수역(면)",
    name: "TL_HNINTZ_A",
    color: "#00aa66",
    checked: false,
    zoomTo: false
  },
  {
    group: "해양영토",
    title: "한일중간수역(선)",
    name: "TL_HNINTZ_L",
    color: "#0099cc",
    checked: false,
    zoomTo: false
  },
  {
    group: "해양영토",
    title: "한중과도수역",
    name: "TL_GDSE_A",
    color: "#ff9900",
    checked: false,
    zoomTo: false
  },
  {
    group: "해양영토",
    title: "한중잠정조치수역",
    name: "TL_HJPMMP_A",
    color: "#cc33cc",
    checked: false,
    zoomTo: false
  },
  {
  	group: "해양영토",
  	    title: "북방한계선",
  	    name: "NLL",
  	    color: "#81C784",
  	    checked: false,
  	    zoomTo: false,
  	    type: "geojson",
  	    url: "/data/NLL.geojson"
    }
];

function initTerritoryLayers() {
  registerLayerConfigs(TERRITORY_LAYERS);
}