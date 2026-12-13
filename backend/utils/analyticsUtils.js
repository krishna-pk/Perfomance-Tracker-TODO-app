const DAY_SECONDS = 24 * 60 * 60;

const getUtcWeekDays = (date = new Date()) => {
    const currentDay = Math.floor(date.getTime() / (DAY_SECONDS * 1000));
    const weekday = new Date(currentDay * DAY_SECONDS * 1000).getUTCDay();
    const monday = currentDay - ((weekday + 6) % 7);

    return Array.from({ length: 7 }, (_, index) => {
        const day = monday + index;
        const dateAtUtcMidnight = new Date(day * DAY_SECONDS * 1000);

        return {
            day,
            start: day * DAY_SECONDS,
            end: (day + 1) * DAY_SECONDS,
            name: dateAtUtcMidnight.toLocaleDateString("en-US", {
                weekday: "long",
                timeZone: "UTC"
            })
        };
    });
};

const calculateStreak = (completionDays, today = Math.floor(Date.now() / (DAY_SECONDS * 1000))) => {
    const days = [...new Set(completionDays.map(Number))]
        .filter(Number.isInteger)
        .sort((a, b) => b - a);

    if (days.length === 0) {
        return { currentStreak: 0, longestStreak: 0 };
    }

    let longestStreak = 1;
    let streak = 1;

    for (let index = 1; index < days.length; index++) {
        if (days[index - 1] - days[index] === 1) {
            streak++;
            longestStreak = Math.max(longestStreak, streak);
        } else {
            streak = 1;
        }
    }

    let currentStreak = 0;
    if (days[0] === today || days[0] === today - 1) {
        currentStreak = 1;
        for (let index = 1; index < days.length && days[index - 1] - days[index] === 1; index++) {
            currentStreak++;
        }
    }

    return { currentStreak, longestStreak };
};

module.exports = {
    getUtcWeekDays,
    calculateStreak
};
