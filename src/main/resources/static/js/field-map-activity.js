/**
 * 활동정보 레이어 속성 필드명 한글 매핑
 */
var FIELD_NAME_MAP_ACTIVITY = {
  fid: "원본 ID",
  mmsi: "MMSI",
  vessel_name: "선박명",
  recv_time: "수신시각",
  track_date: "항적 일자",
  start_time: "시작시각",
  end_time: "종료시각",
  point_count: "수신 포인트 수",
  avg_sog: "평균 대지속력(SOG)",
  latitude: "위도",
  longitude: "경도",
  sog: "대지속력(SOG)",
  cog: "대지진로(COG)",
  heading: "선수방향",
  feature_id: "피처 ID",
  layerCode: "레이어 코드",
  layerName: "레이어명"
};

registerFieldNameMap(FIELD_NAME_MAP_ACTIVITY);
