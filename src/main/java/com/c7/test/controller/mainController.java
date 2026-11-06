package com.c7.test.controller;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Controller
public class mainController {

	@GetMapping("/")
	public String loginPage() {
		return "WFSTest";
	}

	@RestController
	@RequestMapping("/api/khoa")
	public class KhoaWfsController {

		private static final String SERVICE_KEY = "45FF0DA36863FE5D975E63CB6";

		@GetMapping(value = "/wfs", produces = "application/xml; charset=UTF-8")
		public ResponseEntity<String> getWfs(@RequestParam("layer") String layer) throws Exception {

			String url = "https://www.khoa.go.kr/oceanmap/otmsWfsApi.do" + "?ServiceKey=" + SERVICE_KEY + "&Layer="
					+ layer + "&minlon=110%5E0%5E0" + "&minlat=20%5E0%5E0" + "&maxlon=150%5E0%5E0"
					+ "&maxlat=50%5E0%5E0" + "&srsName=EPSG:5179";

			HttpClient client = HttpClient.newHttpClient();

			HttpRequest request = HttpRequest.newBuilder().uri(URI.create(url)).GET().build();

			HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

			return ResponseEntity.status(response.statusCode()).body(response.body());
		}

		/**
		 * QGIS가 생성한 WMS GetMap 요청을 개방해 서버 형식으로 변환한다.
		 * 개방해 서버가 GetCapabilities를 제공하지 않고 파라미터 대소문자에도
		 * 민감하므로 QGIS에서는 이 프록시를 통해 배경지도를 조회한다.
		 */
		@GetMapping(value = "/basemap", produces = MediaType.IMAGE_PNG_VALUE)
		public ResponseEntity<byte[]> getBasemap(@RequestParam Map<String, String> params) throws Exception {
			String bbox = getParam(params, "BBOX");
			String width = getParam(params, "WIDTH");
			String height = getParam(params, "HEIGHT");

			if (bbox == null || width == null || height == null) {
				return ResponseEntity.badRequest().body(new byte[0]);
			}

			String srs = firstNonBlank(
					getParam(params, "SRS"),
					getParam(params, "CRS"),
					"EPSG:5179");

			String url = "https://www.khoa.go.kr/oceanmap/BASEMAP_RLTMHL/wmsVectordata.do"
					+ "?SERVICE=WMS"
					+ "&VERSION=1.1.1"
					+ "&REQUEST=GetMap"
					+ "&LAYERS=" + encode(firstNonBlank(getParam(params, "LAYERS"), "KHOA_BASEMAP"))
					+ "&STYLES=" + encode(firstNonBlank(getParam(params, "STYLES"), ""))
					+ "&FORMAT=image%2Fpng"
					+ "&TRANSPARENT=true"
					+ "&WIDTH=" + encode(width)
					+ "&HEIGHT=" + encode(height)
					+ "&SRS=" + encode(srs)
					+ "&BBOX=" + encode(bbox);

			HttpRequest request = HttpRequest.newBuilder()
					.uri(URI.create(url))
					.GET()
					.build();

			HttpResponse<byte[]> response = HttpClient.newHttpClient().send(
					request,
					HttpResponse.BodyHandlers.ofByteArray());

			MediaType contentType = response.headers()
					.firstValue("Content-Type")
					.filter(value -> value.toLowerCase().startsWith("image/png"))
					.map(value -> MediaType.IMAGE_PNG)
					.orElse(MediaType.APPLICATION_OCTET_STREAM);

			return ResponseEntity.status(response.statusCode())
					.contentType(contentType)
					.body(response.body());
		}

		private String getParam(Map<String, String> params, String name) {
			return params.entrySet().stream()
					.filter(entry -> entry.getKey().equalsIgnoreCase(name))
					.map(Map.Entry::getValue)
					.findFirst()
					.orElse(null);
		}

		private String firstNonBlank(String... values) {
			for (String value : values) {
				if (value != null && !value.isBlank()) {
					return value;
				}
			}
			return "";
		}

		private String encode(String value) {
			return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20");
		}
	}
}
