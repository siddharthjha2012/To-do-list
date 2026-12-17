"use strict";

const CACHE_NAME = "wastewise-offline-v14";

const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./styles.css",
  "./styles.css?v=11",
  "./disposal-engine.js",
  "./disposal-engine.js?v=11",
  "./symbol-ocr.js",
  "./symbol-ocr.js?v=11",
  "./organic-assistant.js",
  "./organic-assistant.js?v=11",
  "./voice-assistant.js",
  "./voice-assistant.js?v=11",
  "./i18n.js",
  "./i18n.js?v=11",
  "./app.js",
  "./app.js?v=11",
  "./vendor/tf.min.js",
  "./vendor/teachablemachine-image.min.js",
  "./vendor/tesseract/tesseract.min.js",
  "./vendor/tesseract/worker.min.js",
  "./vendor/tesseract/tesseract-core.wasm.js",
  "./vendor/tesseract/tesseract-core-simd.wasm.js",
  "./vendor/tesseract/eng.traineddata.gz",
  "./model/model.json",
  "./model/metadata.json",
  "./model/weights.bin",
  "./assets/verdict-couple.jpg",
  "./audio/en/wet-organic.mp3",
  "./audio/en/paper-cardboard.mp3",
  "./audio/en/plastic.mp3",
  "./audio/en/metal.mp3",
  "./audio/en/ewaste-hazardous.mp3",
  "./audio/en/others.mp3",
  "./audio/en/empty.mp3",
  "./audio/en/low-confidence.mp3",
  "./audio/hi/wet-organic.mp3",
  "./audio/hi/paper-cardboard.mp3",
  "./audio/hi/plastic.mp3",
  "./audio/hi/metal.mp3",
  "./audio/hi/ewaste-hazardous.mp3",
  "./audio/hi/others.mp3",
  "./audio/hi/empty.mp3",
  "./audio/hi/low-confidence.mp3",
  "./audio/as/wet-organic.mp3",
  "./audio/as/paper-cardboard.mp3",
  "./audio/as/plastic.mp3",
  "./audio/as/metal.mp3",
  "./audio/as/ewaste-hazardous.mp3",
  "./audio/as/others.mp3",
  "./audio/as/empty.mp3",
  "./audio/as/low-confidence.mp3"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.allSettled(
        PRECACHE_URLS.map(function (url) {
          return cache.add(url);
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (key) { return key !== CACHE_NAME; })
            .map(function (key) { return caches.delete(key); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  const isCodeOrHtml =
    event.request.mode === "navigate" ||
    reqUrl.pathname.endsWith(".html") ||
    reqUrl.pathname.endsWith(".css") ||
    reqUrl.pathname.endsWith(".js") ||
    reqUrl.pathname === "/";

  if (isCodeOrHtml) {
    event.respondWith(
      fetch(event.request).then(function (response) {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(event.request, copy); });
        }
        return response;
      }).catch(function () {
        return caches.match(event.request).then(function (cached) {
          return cached || (event.request.mode === "navigate" ? caches.match("./index.html") : undefined);
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(function (cached) {
      if (cached) return cached;
      return fetch(event.request).then(function (response) {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(event.request, copy); });
        }
        return response;
      });
    })
  );
});
