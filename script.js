// HIỂN THỊ NGÀY HIỆN TẠI
const today = new Date();
const todayElement = document.getElementById("today");

if (todayElement) {
    todayElement.textContent = today.toLocaleDateString("vi-VN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

// ===== CHUYỂN GIAO DIỆN SÁNG / TỐI =====

function toggleTheme() {
    document.body.classList.toggle("dark");

    const isDark = document.body.classList.contains("dark");

    localStorage.setItem("mellowTheme", isDark ? "dark" : "light");
}

// Giữ giao diện đã chọn khi mở lại trang
(function () {
    const savedTheme = localStorage.getItem("mellowTheme");

    if (savedTheme === "dark") {
        document.body.classList.add("dark");
    }
})();

// ===== MELLOW LIFE - THỜI KHÓA BIỂU =====

const getData = (key, fallback) => {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
};

let events = getData("mellowEvents", []);
let tasks = getData("mellowTasks", []);
let rest = getData("mellowRest", {
    sleepStart: "23:00",
    sleepEnd: "07:00",
    restStart: "12:00",
    restEnd: "13:00"
});

let currentDate = new Date();
let draggedEvent = null;

const $ = id => document.getElementById(id);

function saveData() {
    localStorage.setItem("mellowEvents", JSON.stringify(events));
    localStorage.setItem("mellowTasks", JSON.stringify(tasks));
    localStorage.setItem("mellowRest", JSON.stringify(rest));
}

function dateString(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function fromDate(str) {
    const [y, m, d] = str.split("-").map(Number);
    return new Date(y, m - 1, d);
}

function addDays(date, n) {
    const result = new Date(date);
    result.setDate(result.getDate() + n);
    return result;
}

function startOfWeek(date) {
    const result = new Date(date);
    const day = result.getDay();
    result.setDate(result.getDate() - (day === 0 ? 6 : day - 1));
    result.setHours(0, 0, 0, 0);
    return result;
}

function formatDate(date) {
    return date.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });
}

function initTKB() {
    if (!$("weekGrid")) return;

    $("today").textContent = new Date().toLocaleDateString("vi-VN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });

    $("selectedDate").value = dateString(currentDate);
    $("eventDate").value = dateString(currentDate);
    $("taskDate").value = dateString(currentDate);

    $("sleepStart").value = rest.sleepStart;
    $("sleepEnd").value = rest.sleepEnd;
    $("restStart").value = rest.restStart;
    $("restEnd").value = rest.restEnd;

    renderAll();
}

function changeWeek(n) {
    currentDate = addDays(currentDate, n * 7);
    $("selectedDate").value = dateString(currentDate);
    renderAll();
}

function goToday() {
    currentDate = new Date();
    $("selectedDate").value = dateString(currentDate);
    renderAll();
}

function renderAll() {
    renderCalendar();
    renderTasks();
    renderEvents();
}

function renderCalendar() {
    const grid = $("weekGrid");
    grid.innerHTML = "";

    const mode = $("viewMode").value;
    const start = mode === "day"
        ? fromDate(dateString(currentDate))
        : startOfWeek(currentDate);

    const count = mode === "day" ? 1 : 7;
    const end = addDays(start, count - 1);

    $("weekLabel").textContent =
        `${formatDate(start)} – ${formatDate(end)}`;

    for (let i = 0; i < count; i++) {
        const date = addDays(start, i);
        const key = dateString(date);
        const dayEvents = events.filter(e => e.date === key)
            .sort((a, b) => a.start.localeCompare(b.start));

        const column = document.createElement("div");
        column.className = "day-column";

        if (key === dateString(new Date())) {
            column.classList.add("today");
        }

        column.innerHTML = `
            <div class="day-title">
                ${date.toLocaleDateString("vi-VN", {
                    weekday: "short"
                })}
                <strong>${date.getDate()}</strong>
            </div>
            <div class="day-events"></div>
        `;

        const eventContainer = column.querySelector(".day-events");

        if (!dayEvents.length) {
            eventContainer.innerHTML =
                `<small style="color:#b5a3b3">Chưa có lịch</small>`;
        }

        dayEvents.forEach(event => {
            const item = document.createElement("div");
            item.className = `calendar-event ${event.color}`;
            item.draggable = true;

            item.innerHTML = `
                <strong>${event.start} - ${event.end}</strong><br>
                ${escapeHTML(event.name)}
            `;

            item.addEventListener("dragstart", () => {
                draggedEvent = event.id;
            });

            eventContainer.appendChild(item);
        });

        column.addEventListener("dragover", e => e.preventDefault());

        column.addEventListener("drop", e => {
            e.preventDefault();

            if (!draggedEvent) return;

            const event = events.find(e => e.id === draggedEvent);
            if (!event) return;

            event.date = key;
            draggedEvent = null;

            saveData();
            renderAll();
        });

        grid.appendChild(column);
    }
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// THÊM LỊCH
$("eventForm")?.addEventListener("submit", e => {
    e.preventDefault();

    const name = $("eventName").value.trim();
    const date = $("eventDate").value;
    const start = $("eventStart").value;
    const end = $("eventEnd").value;

    if (!name || !date || start >= end) {
        alert("Vui lòng kiểm tra tên lịch và thời gian!");
        return;
    }

    events.push({
        id: Date.now(),
        name,
        date,
        start,
        end,
        category: $("eventCategory").value,
        color: $("eventColor").value
    });

    saveData();
    e.target.reset();

    $("eventDate").value = dateString(currentDate);
    renderAll();
});

// GIỜ NGHỈ
function saveRest() {
    rest = {
        sleepStart: $("sleepStart").value,
        sleepEnd: $("sleepEnd").value,
        restStart: $("restStart").value,
        restEnd: $("restEnd").value
    };

    saveData();
    alert("Đã lưu thời gian nghỉ 🌙");
}

// THÊM CÔNG VIỆC
$("taskForm")?.addEventListener("submit", e => {
    e.preventDefault();

    tasks.push({
        id: Date.now(),
        name: $("taskName").value.trim(),
        date: $("taskDate").value,
        duration: Number($("taskDuration").value),
        deadline: $("taskDeadline").value,
        category: $("taskCategory").value,
        priority: $("taskPriority").value
    });

    saveData();
    e.target.reset();
    $("taskDate").value = dateString(currentDate);
    renderAll();
});

// DANH SÁCH CÔNG VIỆC
function renderTasks() {
    const box = $("taskList");
    if (!box) return;

    if (!tasks.length) {
        box.textContent = "Chưa có công việc chờ xếp lịch ✨";
        return;
    }

    box.innerHTML = "";

    tasks.forEach(task => {
        const item = document.createElement("div");
        item.className = "task-item";

        item.innerHTML = `
            <div>
                <strong>${escapeHTML(task.name)}</strong><br>
                <small>${formatDate(fromDate(task.date))}
                · ${task.duration} phút</small>
                <br>
                <small class="priority-${task.priority}">
                    ${task.priority === "high" ? "Ưu tiên cao" :
                      task.priority === "medium" ? "Ưu tiên vừa" :
                      "Ưu tiên thấp"}
                </small>
            </div>
            <button class="delete-btn">Xóa</button>
        `;

        item.querySelector("button").onclick = () => {
            tasks = tasks.filter(t => t.id !== task.id);
            saveData();
            renderAll();
        };

        box.appendChild(item);
    });
}

// TỰ ĐỘNG PHÂN BỔ CÔNG VIỆC
function toMinutes(time) {
    const [h, m] = time.split(":").map(Number);
    return h * 60 + m;
}

function toTime(minutes) {
    return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

function autoSchedule() {
    if (!tasks.length) {
        alert("Em chưa có công việc cần xếp lịch!");
        return;
    }

    const sorted = [...tasks].sort((a, b) => {
        const priority = { high: 0, medium: 1, low: 2 };
        return priority[a.priority] - priority[b.priority];
    });

    const remaining = [];

    sorted.forEach(task => {
        const startLimit = toMinutes("07:00");
        const endLimit = Math.min(
            toMinutes("22:00"),
            toMinutes(task.deadline)
        );

        const sleepStart = toMinutes(rest.sleepStart);
        const sleepEnd = toMinutes(rest.sleepEnd);
        const lunchStart = toMinutes(rest.restStart);
        const lunchEnd = toMinutes(rest.restEnd);

        const dateEvents = events.filter(e => e.date === task.date);

        let placed = false;

        for (let start = startLimit;
             start + task.duration <= endLimit;
             start += 15) {

            const end = start + task.duration;

            const overlap = (a, b, c, d) => a < d && c < b;

            // Không xếp vào giờ nghỉ trưa
            if (overlap(start, end, lunchStart, lunchEnd)) continue;

            // Không xếp vào giờ ngủ
            let sleeping = false;

            if (sleepStart > sleepEnd) {
                sleeping =
                    overlap(start, end, sleepStart, 1440) ||
                    overlap(start, end, 0, sleepEnd);
            } else {
                sleeping = overlap(start, end, sleepStart, sleepEnd);
            }

            if (sleeping) continue;

            // Kiểm tra trùng lịch
            const busy = dateEvents.some(event =>
                overlap(
                    start, end,
                    toMinutes(event.start),
                    toMinutes(event.end)
                )
            );

            if (busy) continue;

            events.push({
                id: Date.now() + Math.random(),
                name: task.name,
                date: task.date,
                start: toTime(start),
                end: toTime(end),
                category: task.category,
                color: "mint"
            });

            placed = true;
            break;
        }

        if (!placed) remaining.push(task);
    });

    tasks = remaining;

    saveData();
    renderAll();

    alert(
        remaining.length
        ? `Đã xếp lịch thành công! Còn ${remaining.length} công việc chưa tìm được thời gian phù hợp.`
        : "Tuyệt vời! Tất cả công việc đã được xếp lịch 🌷"
    );
}

// DANH SÁCH LỊCH
function renderEvents() {
    const box = $("eventList");
    if (!box) return;

    if (!events.length) {
        box.textContent = "Chưa có lịch trình.";
        return;
    }

    box.innerHTML = "";

    [...events].sort((a, b) =>
        a.date.localeCompare(b.date) ||
        a.start.localeCompare(b.start)
    ).forEach(event => {
        const item = document.createElement("div");
        item.className = "event-item";

        item.innerHTML = `
            <div>
                <strong>${escapeHTML(event.name)}</strong><br>
                <small>
                    ${formatDate(fromDate(event.date))}
                    · ${event.start} – ${event.end}
                    · ${escapeHTML(event.category)}
                </small>
            </div>
            <button class="delete-btn">Xóa</button>
        `;

        item.querySelector("button").onclick = () => {
            events = events.filter(e => e.id !== event.id);
            saveData();
            renderAll();
        };

        box.appendChild(item);
    });
}

// CHỌN NGÀY / KIỂU XEM
$("selectedDate")?.addEventListener("change", e => {
    if (!e.target.value) return;
    currentDate = fromDate(e.target.value);
    renderAll();
});

$("viewMode")?.addEventListener("change", renderCalendar);

// KHỞI ĐỘNG
initTKB();

/* ===== MELLOW LIFE - TÀI CHÍNH ===== */

const financeGet = (key, fallback) => {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
};

let financeData = financeGet("mellowFinance", []);

const moneyFormat = amount =>
    Number(amount).toLocaleString("vi-VN") + "đ";

function financeSave() {
    localStorage.setItem("mellowFinance", JSON.stringify(financeData));
}

function financeInit() {
    if (!document.getElementById("financeForm")) return;

    document.getElementById("today").textContent =
        new Date().toLocaleDateString("vi-VN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    document.getElementById("financeDate").value =
        new Date().toISOString().slice(0, 10);

    document.getElementById("financeForm")
        .addEventListener("submit", financeSubmit);

    document.getElementById("cancelEdit")
        .addEventListener("click", financeReset);

    document.getElementById("filterType")
        .addEventListener("change", financeRender);

    document.getElementById("filterMonth")
        .addEventListener("change", financeRender);

    financeRender();
}

// THÊM VÀ CẬP NHẬT
function financeSubmit(e) {
    e.preventDefault();

    const id = document.getElementById("editId").value;
    const name = document.getElementById("financeName").value.trim();
    const amount = Number(document.getElementById("financeAmount").value);
    const type = document.getElementById("financeType").value;
    const category = document.getElementById("financeCategory").value;
    const date = document.getElementById("financeDate").value;
    const note = document.getElementById("financeNote").value.trim();

    if (!name || !date || !Number.isSafeInteger(amount) || amount <= 0) {
        alert("Vui lòng nhập thông tin và số tiền hợp lệ!");
        return;
    }

    const transaction = {
        id: id ? Number(id) : Date.now(),
        name,
        amount,
        type,
        category,
        date,
        note
    };

    if (id) {
        financeData = financeData.map(item =>
            item.id === Number(id) ? transaction : item
        );
    } else {
        financeData.push(transaction);
    }

    financeSave();
    financeReset();
    financeRender();
}

// SỬA
function financeEdit(id) {
    const item = financeData.find(x => x.id === id);
    if (!item) return;

    document.getElementById("editId").value = item.id;
    document.getElementById("financeName").value = item.name;
    document.getElementById("financeAmount").value = item.amount;
    document.getElementById("financeType").value = item.type;
    document.getElementById("financeCategory").value = item.category;
    document.getElementById("financeDate").value = item.date;
    document.getElementById("financeNote").value = item.note || "";

    document.getElementById("formTitle").textContent =
        "✎ Chỉnh sửa giao dịch";

    document.getElementById("saveFinanceBtn").textContent =
        "Lưu thay đổi";

    document.getElementById("cancelEdit").hidden = false;

    document.getElementById("financeForm")
        .scrollIntoView({ behavior: "smooth" });
}

// HỦY SỬA
function financeReset() {
    document.getElementById("financeForm").reset();
    document.getElementById("editId").value = "";

    document.getElementById("formTitle").textContent =
        "✿ Thêm giao dịch mới";

    document.getElementById("saveFinanceBtn").textContent =
        "+ Thêm giao dịch";

    document.getElementById("cancelEdit").hidden = true;

    document.getElementById("financeDate").value =
        new Date().toISOString().slice(0, 10);
}

// XÓA
function financeDelete(id) {
    const item = financeData.find(x => x.id === id);
    if (!item) return;

    if (!confirm(`Em có chắc muốn xóa giao dịch "${item.name}" không?`)) {
        return;
    }

    financeData = financeData.filter(x => x.id !== id);

    if (Number(document.getElementById("editId").value) === id) {
        financeReset();
    }

    financeSave();
    financeRender();
}

// HIỂN THỊ GIAO DỊCH
function financeRender() {
    const tbody = document.getElementById("financeList");
    if (!tbody) return;

    const filterType = document.getElementById("filterType").value;
    const filterMonth = document.getElementById("filterMonth").value;

    const filtered = financeData
        .filter(item =>
            filterType === "all" || item.type === filterType
        )
        .filter(item =>
            !filterMonth || item.date.startsWith(filterMonth)
        )
        .sort((a, b) => b.date.localeCompare(a.date));

    tbody.innerHTML = "";

    filtered.forEach(item => {
        const tr = document.createElement("tr");

        const amountClass =
            item.type === "income" ? "money-income" : "money-expense";

        const sign = item.type === "income" ? "+" : "-";

        tr.innerHTML = `
            <td>
                <strong>${financeEscape(item.name)}</strong>
                ${item.note ? `<br><small>${financeEscape(item.note)}</small>` : ""}
            </td>
            <td>${financeEscape(item.category)}</td>
            <td>${item.date.split("-").reverse().join("/")}</td>
            <td class="${amountClass}">
                ${sign}${moneyFormat(item.amount)}
            </td>
            <td>
                <div class="action-buttons">
                    <button class="edit-finance"
                        onclick="financeEdit(${item.id})">Sửa</button>
                    <button class="delete-finance"
                        onclick="financeDelete(${item.id})">Xóa</button>
                </div>
            </td>
        `;

        tbody.appendChild(tr);
    });

    document.getElementById("emptyFinance").hidden =
        filtered.length > 0;

    financeUpdateStats();
}

// CHỐNG CHÈN HTML TỪ NỘI DUNG NHẬP
function financeEscape(value) {
    return String(value).replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[c]);
}

// CẬP NHẬT SỐ DƯ VÀ BIỂU ĐỒ
function financeUpdateStats() {
    const income = financeData
        .filter(x => x.type === "income")
        .reduce((sum, x) => sum + x.amount, 0);

    const expense = financeData
        .filter(x => x.type === "expense")
        .reduce((sum, x) => sum + x.amount, 0);

    document.getElementById("totalIncome").textContent =
        moneyFormat(income);

    document.getElementById("totalExpense").textContent =
        moneyFormat(expense);

    document.getElementById("totalBalance").textContent =
        moneyFormat(income - expense);

    const total = income + expense;

    const incomePercent = total ? income / total * 100 : 0;
    const expensePercent = total ? expense / total * 100 : 0;

    document.getElementById("incomeBar").style.width =
        incomePercent + "%";

    document.getElementById("expenseBar").style.width =
        expensePercent + "%";

    document.getElementById("incomePercent").textContent =
        Math.round(incomePercent) + "%";

    document.getElementById("expensePercent").textContent =
        Math.round(expensePercent) + "%";
}

financeInit();


/* ===== MELLOW LIFE: ĐẾM NGƯỢC & MỤC TIÊU ===== */

(() => {
    const countdownKey = "mellowCountdowns";
    const personalGoalKey = "mellowGoals";

    const byId = id => document.getElementById(id);

    const getList = key => {
        try {
            return JSON.parse(localStorage.getItem(key)) || [];
        } catch {
            return [];
        }
    };

    const saveList = (key, data) => {
        localStorage.setItem(key, JSON.stringify(data));
    };

    const todayString = () => {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${y}-${m}-${day}`;
    };

    const escapeText = value => String(value ?? "").replace(
        /[&<>"']/g,
        char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]
    );

    const formatDate = value => {
        if (!value) return "Chưa đặt ngày";
        const [y, m, d] = value.split("-");
        return `${d}/${m}/${y}`;
    };

    const daysBetween = date => {
        const [y, m, d] = date.split("-").map(Number);
        const target = Date.UTC(y, m - 1, d);
        const now = new Date();
        const today = Date.UTC(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
        );
        return Math.round((target - today) / 86400000);
    };

    /* ===== ĐỒNG HỒ NGÀY HÔM NAY ===== */

    function showGoalToday() {
        const el = byId("goalToday");
        if (!el) return;

        el.textContent = new Date().toLocaleDateString("vi-VN", {
            weekday: "long",
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        });
    }

    /* ===== ĐẾM NGƯỢC ===== */

    function renderCountdowns() {
        const list = getList(countdownKey);
        const container = byId("countdownList");

        if (!container) return;

        list.sort((a, b) => a.date.localeCompare(b.date));

        if (list.length === 0) {
            container.innerHTML =
                '<div class="goal-empty">🌷 Chưa có sự kiện nào. Hãy thêm một ngày đặc biệt nhé!</div>';
        } else {
            container.innerHTML = list.map(item => {
                const days = daysBetween(item.date);

                let message = "";
                if (days > 0) {
                    message = `Còn ${days} ngày nữa`;
                } else if (days === 0) {
                    message = "Hôm nay là ngày đặc biệt!";
                } else {
                    message = `Đã qua ${Math.abs(days)} ngày`;
                }

                return `
                    <article class="countdown-card">
                        <div class="countdown-icon">${escapeText(item.icon)}</div>
                        <h3>${escapeText(item.name)}</h3>
                        <p>📅 ${formatDate(item.date)}</p>
                        <div class="countdown-number">
                            ${message}
                        </div>
                        <p>${escapeText(item.note || "Một ngày đáng nhớ ♡")}</p>

                        <div class="countdown-actions">
                            <button class="goal-action"
                                data-countdown-edit="${item.id}">✎ Sửa</button>
                            <button class="goal-action delete"
                                data-countdown-delete="${item.id}">✕ Xóa</button>
                        </div>
                    </article>
                `;
            }).join("");
        }

        byId("countdownTotal").textContent =
            list.filter(item => daysBetween(item.date) >= 0).length;
    }

    function resetCountdownForm() {
        byId("countdownForm").reset();
        byId("countdownEditId").value = "";
        byId("countdownCancel").hidden = true;
    }

    byId("countdownForm")?.addEventListener("submit", event => {
        event.preventDefault();

        const id = byId("countdownEditId").value;
        const list = getList(countdownKey);

        const item = {
            id: id || String(Date.now() + Math.random()),
            name: byId("countdownName").value.trim(),
            date: byId("countdownDate").value,
            icon: byId("countdownIcon").value,
            note: byId("countdownNote").value.trim()
        };

        if (!item.name || !item.date) return;

        if (id) {
            const index = list.findIndex(x => String(x.id) === id);
            if (index !== -1) list[index] = item;
        } else {
            list.push(item);
        }

        saveList(countdownKey, list);
        resetCountdownForm();
        renderCountdowns();
    });

    byId("countdownCancel")?.addEventListener("click", resetCountdownForm);

    byId("countdownList")?.addEventListener("click", event => {
        const editButton = event.target.closest("[data-countdown-edit]");
        const deleteButton = event.target.closest("[data-countdown-delete]");

        const list = getList(countdownKey);

        if (editButton) {
            const item = list.find(
                x => String(x.id) === editButton.dataset.countdownEdit
            );

            if (!item) return;

            byId("countdownEditId").value = item.id;
            byId("countdownName").value = item.name;
            byId("countdownDate").value = item.date;
            byId("countdownIcon").value = item.icon;
            byId("countdownNote").value = item.note || "";
            byId("countdownCancel").hidden = false;

            byId("countdownForm").scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        }

        if (deleteButton) {
            const id = deleteButton.dataset.countdownDelete;

            if (!confirm("Em có chắc muốn xóa sự kiện này không?")) return;

            saveList(
                countdownKey,
                list.filter(x => String(x.id) !== id)
            );

            renderCountdowns();
        }
    });

    /* ===== MỤC TIÊU CÁ NHÂN ===== */

    function renderPersonalGoals() {
        const list = getList(personalGoalKey);
        const container = byId("personalGoalList");

        if (!container) return;

        if (list.length === 0) {
            container.innerHTML =
                '<div class="goal-empty">🌼 Chưa có mục tiêu nào. Hãy viết xuống điều em muốn đạt được nhé!</div>';
        } else {
            container.innerHTML = list.map(item => {
                const progress = Math.min(
                    100,
                    Math.max(0, Number(item.progress) || 0)
                );

                const completed = progress === 100;

                return `
                    <article class="personal-goal-card">
                        <div class="personal-goal-top">
                            <div>
                                <h3>${completed ? "🌟 " : "🎯 "}${escapeText(item.name)}</h3>
                                <p>📅 Hạn hoàn thành: ${formatDate(item.deadline)}</p>
                                <p>${escapeText(item.note || "Cố gắng từng ngày nhé!")}</p>
                            </div>

                            <span class="goal-percent">${progress}%</span>
                        </div>

                        <div class="goal-progress-track">
                            <div class="goal-progress-fill"
                                style="width: ${progress}%"></div>
                        </div>

                        <div class="personal-goal-actions">
                            <button class="goal-action"
                                data-goal-edit="${item.id}">✎ Sửa</button>
                            <button class="goal-action delete"
                                data-goal-delete="${item.id}">✕ Xóa</button>
                        </div>
                    </article>
                `;
            }).join("");
        }

        byId("goalTotal").textContent =
            list.filter(x => Number(x.progress) < 100).length;

        byId("goalCompleted").textContent =
            list.filter(x => Number(x.progress) >= 100).length;
    }

    function resetPersonalGoalForm() {
        byId("personalGoalForm").reset();
        byId("personalGoalEditId").value = "";
        byId("personalGoalProgress").value = 0;
        byId("personalGoalCancel").hidden = true;
    }

    byId("personalGoalForm")?.addEventListener("submit", event => {
        event.preventDefault();

        const id = byId("personalGoalEditId").value;
        const list = getList(personalGoalKey);

        const progress = Math.min(
            100,
            Math.max(0, Number(byId("personalGoalProgress").value) || 0)
        );

        const item = {
            id: id || String(Date.now() + Math.random()),
            name: byId("personalGoalName").value.trim(),
            deadline: byId("personalGoalDeadline").value,
            progress,
            note: byId("personalGoalNote").value.trim()
        };

        if (!item.name) return;

        if (id) {
            const index = list.findIndex(x => String(x.id) === id);
            if (index !== -1) list[index] = item;
        } else {
            list.push(item);
        }

        saveList(personalGoalKey, list);
        resetPersonalGoalForm();
        renderPersonalGoals();
    });

    byId("personalGoalCancel")?.addEventListener(
        "click",
        resetPersonalGoalForm
    );

    byId("personalGoalList")?.addEventListener("click", event => {
        const editButton = event.target.closest("[data-goal-edit]");
        const deleteButton = event.target.closest("[data-goal-delete]");

        const list = getList(personalGoalKey);

        if (editButton) {
            const item = list.find(
                x => String(x.id) === editButton.dataset.goalEdit
            );

            if (!item) return;

            byId("personalGoalEditId").value = item.id;
            byId("personalGoalName").value = item.name;
            byId("personalGoalDeadline").value = item.deadline || "";
            byId("personalGoalProgress").value = item.progress;
            byId("personalGoalNote").value = item.note || "";
            byId("personalGoalCancel").hidden = false;

            byId("personalGoalForm").scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        }

        if (deleteButton) {
            const id = deleteButton.dataset.goalDelete;

            if (!confirm("Em có chắc muốn xóa mục tiêu này không?")) return;

            saveList(
                personalGoalKey,
                list.filter(x => String(x.id) !== id)
            );

            renderPersonalGoals();
        }
    });

    /* ===== KHỞI ĐỘNG ===== */

    if (byId("countdownForm") && byId("personalGoalForm")) {
        showGoalToday();
        renderCountdowns();
        renderPersonalGoals();
    }
})();
