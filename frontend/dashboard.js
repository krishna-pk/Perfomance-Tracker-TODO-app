const API_URL = window.TODO_API_URL;

// ===============================
// LOAD ANALYTICS
// ===============================

loadAnalytics();

document.getElementById("logout-btn").addEventListener("click", async () => {
    try {
        const response = await fetch(`${API_URL}/auth/logout`, {
            method: "POST",
            credentials: "include"
        });
        if (!response.ok) {
            throw new Error(`Logout failed with status ${response.status}`);
        }
        window.location.href = "login.html";
    } catch (error) {
        console.error("Logout error:", error);
        alert("Could not log out. Please check your connection and try again.");
    }
});

async function loadAnalytics() {

    try {

        const response = await fetch(
            `${API_URL}/analytics/weekly`,
            {
                method: "GET",

                credentials: "include"
            }
        );

        const data = await response.json();

        if (!response.ok) {

            if (response.status === 401) {
                window.location.href = "login.html";
                return;
            }
            alert(data.message || "Failed to load analytics");

            return;
        }

        console.log("Analytics data:", data);

        displayAnalytics(data);

    } catch (error) {

        console.error("Analytics error:", error);

    }
}

// ===============================
// DISPLAY ANALYTICS
// ===============================

function displayAnalytics(data) {

    document.getElementById("total-tasks").textContent =
        data.totalTasks;

    document.getElementById("completed-tasks").textContent =
        data.completedTasks;

    document.getElementById("incomplete-tasks").textContent =
        data.incompleteTasks;

    document.getElementById("completion-rate").textContent =
        `${data.completionRate}%`;

    document.getElementById("productivity-score").textContent =
        data.productivityScore;

    document.getElementById("current-streak").textContent =
        data.currentStreak;

    document.getElementById("longest-streak").textContent =
        data.longestStreak;

    document.getElementById("overdue-tasks").textContent =
        data.overdueTasks;

    document.getElementById("most-productive-day").textContent =
        data.mostProductiveDay || "-";

    document.getElementById("least-productive-day").textContent =
        data.leastProductiveDay || "-";

           createWeeklyChart(data);
           createPriorityChart(data);
}

function createWeeklyChart(data) {
    const ctx = document.getElementById("weekly-chart");

    new Chart(ctx, {
        type: "bar",
        data: {
            labels: Object.keys(data.dailyBreakdown),

            datasets: [
                {
                    label: "Tasks Created",
                    data: Object.values(data.dailyBreakdown)
                },
                {
                    label: "Tasks Completed",
                    data: Object.values(data.completedByDay)
                }
            ]
        },

        options: {
            responsive: true,

            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

function createPriorityChart(data) {

    const ctx = document.getElementById("priority-chart");

    new Chart(ctx, {
        type: "doughnut",

        data: {
            labels: ["HIGH", "MEDIUM", "LOW"],

            datasets: [
                {
                    label: "Completion Rate",

                    data: [
                        data.priorityPerformance.HIGH.completionRate,
                        data.priorityPerformance.MEDIUM.completionRate,
                        data.priorityPerformance.LOW.completionRate
                    ]
                }
            ]
        },

        options: {
            responsive: true,

            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });
}