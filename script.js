
/* =====================================
   THE VALLEY - 홈페이지 기능
   ===================================== */

// Apps Script 웹 앱 배포 후 주소 입력
const API_URL = "https://script.google.com/a/macros/goedu.kr/s/AKfycbx-MspMGZI_LP2YFBe0DZ7-7rrkfCyECoMl3Ev5zUM_s9t8dYUm6yjZ5iRFteJ-sunA/exec";

// 객실별 가격 (프로젝트용 가정)
const rooms = {
  "일반 객실 1": { weekday: 140000, weekend: 150000, peak: 170000 },
  "일반 객실 2": { weekday: 140000, weekend: 150000, peak: 170000 },
  "일반 객실 3": { weekday: 140000, weekend: 150000, peak: 170000 },
  "일반 객실 4": { weekday: 140000, weekend: 150000, peak: 170000 },
  "일반 객실 5": { weekday: 140000, weekend: 150000, peak: 170000 },
  "일반 객실 6": { weekday: 140000, weekend: 150000, peak: 170000 },
  "일반 객실 7": { weekday: 140000, weekend: 150000, peak: 170000 },
  "일반 객실 8": { weekday: 140000, weekend: 150000, peak: 170000 },
  "카라반": { weekday: 130000, weekend: 140000, peak: 160000 }
};

const $ = id => document.getElementById(id);

const money = value =>
  new Intl.NumberFormat("ko-KR").format(value) + "원";

// 메뉴 열기
$("menuBtn").addEventListener("click", () => {
  document.querySelector(".header nav").classList.toggle("open");
});

document.querySelectorAll(".header nav a").forEach(link => {
  link.addEventListener("click", () => {
    document.querySelector(".header nav").classList.remove("open");
  });
});

// 객실 선택 버튼
document.querySelectorAll(".room-select").forEach(button => {
  button.addEventListener("click", () => {
    $("room").value = button.dataset.room;
    $("reservation").scrollIntoView({ behavior: "smooth" });
    calculatePrice();
  });
});

// 오늘 이전 날짜 선택 방지
const today = new Date();
today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
const todayString = today.toISOString().split("T")[0];

$("checkin").min = todayString;
$("checkout").min = todayString;

$("checkin").addEventListener("change", () => {
  $("checkout").min = $("checkin").value || todayString;

  if ($("checkout").value && $("checkout").value <= $("checkin").value) {
    $("checkout").value = "";
  }

  calculatePrice();
});

$("checkout").addEventListener("change", calculatePrice);
$("room").addEventListener("change", calculatePrice);

// 성수기 기간 (프로젝트용 가정)
function isPeak(date) {
  const month = date.getMonth() + 1;
  return month === 7 || month === 8;
}

// 주말 요금
function isWeekend(date) {
  const day = date.getDay();
  return day === 5 || day === 6;
}

// 날짜별 예상 금액
function calculatePrice() {
  const roomName = $("room").value;
  const checkin = $("checkin").value;
  const checkout = $("checkout").value;

  if (!roomName || !checkin || !checkout || checkout <= checkin) {
    $("totalPrice").textContent = "날짜와 객실을 선택하세요";
    return;
  }

  const price = rooms[roomName];
  let total = 0;
  let nights = 0;

  const current = new Date(checkin + "T12:00:00");
  const end = new Date(checkout + "T12:00:00");

  while (current < end) {
    if (isPeak(current)) {
      total += price.peak;
    } else if (isWeekend(current)) {
      total += price.weekend;
    } else {
      total += price.weekday;
    }

    current.setDate(current.getDate() + 1);
    nights++;
  }

  $("totalPrice").textContent =
    `${money(total)} (${nights}박)`;
}

// 서버 요청 공통 함수
async function apiRequest(action, data = {}) {
  if (!API_URL || API_URL.includes("여기에_")) {
    throw new Error("먼저 Apps Script 웹 앱 주소를 입력해 주세요.");
  }

  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8"
    },
    body: JSON.stringify({ action, ...data })
  });

  if (!response.ok) {
    throw new Error("서버 통신에 실패했습니다.");
  }

  const result = await response.json();

  if (!result.success) {
    throw new Error(result.message || "요청을 처리하지 못했습니다.");
  }

  return result;
}

// 예약 신청
$("bookingForm").addEventListener("submit", async event => {
  event.preventDefault();

  const button = $("submitBtn");
  const message = $("formMessage");

  if (!$("privacyAgree").checked) {
    message.textContent = "개인정보 수집 및 이용에 동의해 주세요.";
    return;
  }

  const checkin = $("checkin").value;
  const checkout = $("checkout").value;

  if (checkout <= checkin) {
    message.textContent = "체크아웃은 체크인보다 늦어야 합니다.";
    return;
  }

  const room = $("room").value;
  if (!rooms[room]) {
    message.textContent = "객실을 선택해 주세요.";
    return;
  }

  button.disabled = true;
  button.textContent = "예약 처리 중...";
  message.textContent = "";

  try {
    const result = await apiRequest("create", {
      room,
      guests: Number($("guests").value),
      checkin,
      checkout,
      name: $("name").value.trim(),
      last4: $("phoneLast4").value.trim(),
      memo: $("memo").value.trim()
    });

    message.textContent =
      `예약 신청이 완료되었습니다. 예약번호: ${result.bookingId}`;

    $("bookingForm").reset();
    $("totalPrice").textContent = "날짜와 객실을 선택하세요";

  } catch (error) {
    message.textContent = error.message;
  } finally {
    button.disabled = false;
    button.textContent = "예약 신청하기";
  }
});

// 예약 조회
$("lookupForm").addEventListener("submit", async event => {
  event.preventDefault();

  const resultBox = $("lookupResult");
  resultBox.textContent = "조회 중입니다...";

  try {
    const result = await apiRequest("lookup", {
      bookingId: $("lookupNumber").value.trim(),
      last4: $("lookupLast4").value.trim()
    });

    const booking = result.booking;

    resultBox.textContent =
      `예약번호: ${booking.bookingId}\n` +
      `객실: ${booking.room}\n` +
      `체크인: ${booking.checkin}\n` +
      `체크아웃: ${booking.checkout}\n` +
      `인원: ${booking.guests}명\n` +
      `예약 상태: ${booking.status}`;

  } catch (error) {
    resultBox.textContent = error.message;
  }
});
