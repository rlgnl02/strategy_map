package com.c7.test.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestTemplate;

@Controller
public class mainController {

	// 메인페이지
	@GetMapping("/")
	public String loginPage() {
		return "WFSTest";
	}

	@RestController
	@RequestMapping("/api/khoa")
	public class KhoaWfsController {

		private static final String SERVICE_KEY = "45FF0DA36863FE5D975E63CB6";

		@GetMapping(value = "/wfs", produces = "application/xml; charset=UTF-8")
		public ResponseEntity<String> getWfs(@RequestParam("layer") String layer) {

			String url = "http://www.khoa.go.kr/oceanmap/otmsWfsApi.do" + "?ServiceKey=" + SERVICE_KEY + "&Layer="
					+ layer + "&minlon=124^0^0" + "&minlat=33^0^0" + "&maxlon=133^0^0" + "&maxlat=39^0^0"
					+ "&srsName=EPSG:5179";

			RestTemplate restTemplate = new RestTemplate();
			String result = restTemplate.getForObject(url, String.class);

			return ResponseEntity.ok(result);
		}
	}

}
