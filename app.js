/**
 * そらとわたし - app.js
 * Phase 1: ホーム / 記録 / localStorage保存
 *
 * データ構造 (将来の履歴・グラフ・API連携を見据えて分離)
 * localStorage key: "soraToWatashi:v1"
 * {
 *   weatherByDate: { "2026-11-28": { weather: "晴れ", updatedAt: ISO } },
 *   records: [
 *     { id, dateKey, createdAt, weather, mood, appetite, energy, conditions: [], memo }
 *   ]
 * }
 */
(function () {
  "use strict";

  var STORAGE_KEY = "soraToWatashi:v1";

  // ---------- Storage層（読み込み・保存を分離） ----------
  function createEmptyStore() {
    return { weatherByDate: {}, records: [] };
  }

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createEmptyStore();
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return createEmptyStore();
      if (!parsed.weatherByDate || typeof parsed.weatherByDate !== "object") parsed.weatherByDate = {};
      if (!Array.isArray(parsed.records)) parsed.records = [];
      return parsed;
    } catch (e) {
      console.warn("loadStore failed", e);
      return createEmptyStore();
    }
  }

  function saveStore(store) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      return true;
    } catch (e) {
      console.error("saveStore failed", e);
      return false;
    }
  }

  function saveWeatherForDate(store, dateKey, weather, nowIso) {
    store.weatherByDate[dateKey] = { weather: weather, updatedAt: nowIso };
  }

  function addRecord(store, record) {
    store.records.push(record);
  }

  function getWeatherForDate(store, dateKey) {
    var entry = store.weatherByDate[dateKey];
    return entry ? entry : null;
  }

  function getRecordsForDate(store, dateKey) {
    return store.records
      .filter(function (r) { return r.dateKey === dateKey; })
      .sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }

  function getLatestRecord(store, dateKey) {
    var list = getRecordsForDate(store, dateKey);
    return list.length ? list[0] : null;
  }

  // ---------- 日付ユーティリティ ----------
  function pad2(n) { return String(n).padStart(2, "0"); }

  function getDateKey(date) {
    return date.getFullYear() + "-" + pad2(date.getMonth() + 1) + "-" + pad2(date.getDate());
  }

  function formatJapaneseDate(date) {
    var weekdays = ["日", "月", "火", "水", "木", "金", "土"];
    return date.getFullYear() + "年" + (date.getMonth() + 1) + "月" + date.getDate() + "日（" + weekdays[date.getDay()] + "）";
  }

  function formatTime(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  function createId() {
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  // ---------- 状態 ----------
  var selection = {
    weather: "",
    mood: "",
    appetite: "",
    energy: "",
    conditions: [] // 複数選択
  };

  // ---------- DOM ----------
  var homeView, recordView, todayDateEl, todayWeatherEl, todayWeatherMetaEl;
  var latestRecordEl, latestEmptyEl, latestTimeEl, todayCountEl;
  var latestMoodEl, latestAppetiteEl, latestEnergyEl, latestConditionEl, latestMemoEl;
  var recordForm, memoInput, formError, recordDateLabel;
  var navHomeBtn, navRecordBtn;

  function cacheDom() {
    homeView = document.getElementById("homeView");
    recordView = document.getElementById("recordView");
    todayDateEl = document.getElementById("todayDate");
    todayWeatherEl = document.getElementById("todayWeather");
    todayWeatherMetaEl = document.getElementById("todayWeatherMeta");
    latestRecordEl = document.getElementById("latestRecord");
    latestEmptyEl = document.getElementById("latestRecordEmpty");
    latestTimeEl = document.getElementById("latestTime");
    todayCountEl = document.getElementById("todayCount");
    latestMoodEl = document.getElementById("latestMood");
    latestAppetiteEl = document.getElementById("latestAppetite");
    latestEnergyEl = document.getElementById("latestEnergy");
    latestConditionEl = document.getElementById("latestCondition");
    latestMemoEl = document.getElementById("latestMemo");
    recordForm = document.getElementById("recordForm");
    memoInput = document.getElementById("memoInput");
    formError = document.getElementById("formError");
    recordDateLabel = document.getElementById("recordDateLabel");
    navHomeBtn = document.getElementById("navHome");
    navRecordBtn = document.getElementById("navRecord");
  }

  // ---------- 画面遷移 ----------
  function showHome() {
    homeView.classList.remove("hidden");
    homeView.classList.add("view-active");
    recordView.classList.add("hidden");
    recordView.classList.remove("view-active");
    navHomeBtn.classList.add("nav-active");
    navRecordBtn.classList.remove("nav-active");
    renderHome();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function showRecord() {
    recordView.classList.remove("hidden");
    recordView.classList.add("view-active");
    homeView.classList.add("hidden");
    homeView.classList.remove("view-active");
    navRecordBtn.classList.add("nav-active");
    navHomeBtn.classList.remove("nav-active");
    var now = new Date();
    recordDateLabel.textContent = formatJapaneseDate(now) + " の記録";
    // 既に今日の天気があれば初期選択に反映
    var store = loadStore();
    var todayKey = getDateKey(now);
    var w = getWeatherForDate(store, todayKey);
    if (w && !selection.weather) {
      setSingleSelection("weather", w.weather);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ---------- ホーム描画 ----------
  function renderHome() {
    var now = new Date();
    var todayKey = getDateKey(now);
    todayDateEl.textContent = formatJapaneseDate(now);

    var store = loadStore();
    var weatherEntry = getWeatherForDate(store, todayKey);
    if (weatherEntry) {
      todayWeatherEl.textContent = weatherEntry.weather;
      todayWeatherMetaEl.textContent = "最終更新 " + formatTime(weatherEntry.updatedAt);
    } else {
      todayWeatherEl.textContent = "まだ記録がありません";
      todayWeatherMetaEl.textContent = "";
    }

    var latest = getLatestRecord(store, todayKey);
    var todays = getRecordsForDate(store, todayKey);

    if (!latest) {
      latestEmptyEl.classList.remove("hidden");
      latestRecordEl.classList.add("hidden");
      latestTimeEl.textContent = "";
      todayCountEl.textContent = "";
      return;
    }

    latestEmptyEl.classList.add("hidden");
    latestRecordEl.classList.remove("hidden");
    latestTimeEl.textContent = formatTime(latest.createdAt) + " の記録";
    latestMoodEl.textContent = latest.mood || "—";
    latestAppetiteEl.textContent = latest.appetite || "—";
    latestEnergyEl.textContent = latest.energy || "—";
    latestConditionEl.textContent = (latest.conditions && latest.conditions.length)
      ? latest.conditions.join("、") : "—";
    latestMemoEl.textContent = latest.memo ? latest.memo : "（なし）";
    todayCountEl.textContent = "今日は " + todays.length + " 件の記録があります";
  }

  // ---------- 選択UI ----------
  function setSingleSelection(group, value) {
    selection[group] = value;
    var container = document.querySelector('[data-group="' + group + '"]');
    if (!container) return;
    container.querySelectorAll(".chip").forEach(function (chip) {
      chip.classList.toggle("is-selected", chip.dataset.value === value);
    });
  }

  function toggleCondition(value) {
    // 「特になし」は排他
    if (value === "特になし") {
      selection.conditions = selection.conditions.includes("特になし") ? [] : ["特になし"];
    } else {
      var withoutNone = selection.conditions.filter(function (v) { return v !== "特になし"; });
      if (withoutNone.includes(value)) {
        selection.conditions = withoutNone.filter(function (v) { return v !== value; });
      } else {
        selection.conditions = withoutNone.concat([value]);
      }
    }
    var container = document.querySelector('[data-group="condition"]');
    if (!container) return;
    container.querySelectorAll(".chip").forEach(function (chip) {
      chip.classList.toggle("is-selected", selection.conditions.includes(chip.dataset.value));
    });
  }

  function bindChipGroups() {
    document.querySelectorAll(".chip-group").forEach(function (groupEl) {
      var group = groupEl.dataset.group;
      groupEl.querySelectorAll(".chip").forEach(function (chip) {
        chip.addEventListener("click", function () {
          var value = chip.dataset.value;
          if (group === "condition") toggleCondition(value);
          else setSingleSelection(group, value);
          hideError();
        });
      });
    });
  }

  function resetForm() {
    selection = { weather: "", mood: "", appetite: "", energy: "", conditions: [] };
    document.querySelectorAll(".chip.is-selected").forEach(function (c) { c.classList.remove("is-selected"); });
    if (memoInput) memoInput.value = "";
    hideError();
  }

  // ---------- バリデーション ----------
  function validateSelection() {
    var missing = [];
    if (!selection.weather) missing.push("天気");
    if (!selection.mood) missing.push("気分");
    if (!selection.appetite) missing.push("食欲");
    if (!selection.energy) missing.push("エネルギー");
    if (!selection.conditions.length) missing.push("体調");
    return missing;
  }

  function showError(message) {
    formError.textContent = message;
    formError.classList.remove("hidden");
    formError.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function hideError() {
    formError.classList.add("hidden");
    formError.textContent = "";
  }

  // ---------- 保存 ----------
  function handleSubmit(event) {
    event.preventDefault();
    var missing = validateSelection();
    if (missing.length) {
      showError("未入力の項目があります：" + missing.join("、") + " を選んでください。");
      return;
    }

    var now = new Date();
    var dateKey = getDateKey(now);
    var nowIso = now.toISOString();

    var record = {
      id: createId(),
      dateKey: dateKey,
      createdAt: nowIso,
      weather: selection.weather,
      mood: selection.mood,
      appetite: selection.appetite,
      energy: selection.energy,
      conditions: selection.conditions.slice(),
      memo: (memoInput.value || "").trim()
    };

    var store = loadStore();
    // 天気は日付単位で上書き管理
    saveWeatherForDate(store, dateKey, record.weather, nowIso);
    // 体調記録は複数件追加
    addRecord(store, record);

    if (!saveStore(store)) {
      showError("保存に失敗しました。ブラウザの空き容量や設定を確認してください。");
      return;
    }

    resetForm();
    showHome();
  }

  // ---------- 初期化 ----------
  function init() {
    cacheDom();
    bindChipGroups();
    renderHome();

    document.getElementById("goRecordBtn").addEventListener("click", showRecord);
    document.getElementById("backHomeBtn").addEventListener("click", showHome);
    document.getElementById("cancelBtn").addEventListener("click", function () { resetForm(); showHome(); });
    navHomeBtn.addEventListener("click", showHome);
    navRecordBtn.addEventListener("click", showRecord);
    recordForm.addEventListener("submit", handleSubmit);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
