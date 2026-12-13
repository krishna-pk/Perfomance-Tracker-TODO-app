const db = require("../config/db");
const { getUtcWeekDays, calculateStreak } = require("../utils/analyticsUtils");

const getAnalytics = async (req, res) => {
  try {
    const userId = req.user.userId;
    const weekDays = getUtcWeekDays();
    const weekParameters = weekDays.flatMap((day) => [
      day.start,
      day.end,
      day.start,
      day.end
    ]);
    const dailyExpressions = weekDays.flatMap((day, index) => [
      `COALESCE(SUM(UNIX_TIMESTAMP(created_at) >= ? AND UNIX_TIMESTAMP(created_at) < ?), 0) AS created_${index}`,
      `COALESCE(SUM(completed = 1 AND UNIX_TIMESTAMP(completed_at) >= ? AND UNIX_TIMESTAMP(completed_at) < ?), 0) AS completed_${index}`
    ]);

    const [rows] = await db.promise().query(
      `SELECT
          COUNT(*) AS totalTasks,
          COALESCE(SUM(COALESCE(completed, 0) = 1), 0) AS completedTasks,
          COALESCE(SUM(COALESCE(completed, 0) = 0), 0) AS incompleteTasks,
          COALESCE(SUM(COALESCE(completed, 0) = 0 AND due_date IS NOT NULL AND due_date < UTC_DATE()), 0) AS overdueTasks,
          COALESCE(SUM(COALESCE(completed, 0) = 0 AND due_date IS NOT NULL), 0) AS tasksWithDueDate,
          COALESCE(SUM(COALESCE(priority, 'MEDIUM') = 'HIGH'), 0) AS highTotal,
          COALESCE(SUM(COALESCE(priority, 'MEDIUM') = 'HIGH' AND COALESCE(completed, 0) = 1), 0) AS highCompleted,
          COALESCE(SUM(COALESCE(priority, 'MEDIUM') = 'MEDIUM'), 0) AS mediumTotal,
          COALESCE(SUM(COALESCE(priority, 'MEDIUM') = 'MEDIUM' AND COALESCE(completed, 0) = 1), 0) AS mediumCompleted,
          COALESCE(SUM(COALESCE(priority, 'MEDIUM') = 'LOW'), 0) AS lowTotal,
          COALESCE(SUM(COALESCE(priority, 'MEDIUM') = 'LOW' AND COALESCE(completed, 0) = 1), 0) AS lowCompleted,
          ${dailyExpressions.join(",\n          ")}
       FROM todos
       WHERE user_id = ?`,
      [...weekParameters, userId]
    );

    const stats = rows[0];
    const totalTasks = Number(stats.totalTasks);
    const completedTasks = Number(stats.completedTasks);
    const incompleteTasks = Number(stats.incompleteTasks);
    const overdueTasks = Number(stats.overdueTasks);
    const tasksWithDueDate = Number(stats.tasksWithDueDate);
    const completionRate = totalTasks === 0
      ? 0
      : Math.round((completedTasks / totalTasks) * 100);

    const dailyBreakdown = {};
    const completedByDay = {};
    weekDays.forEach((day, index) => {
      dailyBreakdown[day.name] = Number(stats[`created_${index}`]);
      completedByDay[day.name] = Number(stats[`completed_${index}`]);
    });

    const priorityPerformance = {
      HIGH: {
        total: Number(stats.highTotal),
        completed: Number(stats.highCompleted)
      },
      MEDIUM: {
        total: Number(stats.mediumTotal),
        completed: Number(stats.mediumCompleted)
      },
      LOW: {
        total: Number(stats.lowTotal),
        completed: Number(stats.lowCompleted)
      }
    };

    Object.values(priorityPerformance).forEach((priority) => {
      priority.completionRate = priority.total === 0
        ? 0
        : Math.round((priority.completed / priority.total) * 100);
    });

    const [completionRows] = await db.promise().query(
      `SELECT DISTINCT FLOOR(UNIX_TIMESTAMP(completed_at) / 86400) AS completionDay
       FROM todos
       WHERE user_id = ? AND COALESCE(completed, 0) = 1 AND completed_at IS NOT NULL
       ORDER BY completionDay DESC`,
      [userId]
    );
    const currentDay = Math.floor(Date.now() / 86400000);
    const streak = calculateStreak(
      completionRows.map((row) => row.completionDay),
      currentDay
    );

    const completedThisWeek = Object.values(completedByDay).reduce((sum, count) => sum + count, 0);
    const dayEntries = Object.entries(completedByDay);
    const mostProductiveDay = completedThisWeek === 0
      ? null
      : dayEntries.reduce((best, current) => current[1] > best[1] ? current : best)[0];
    const leastProductiveDay = completedThisWeek === 0
      ? null
      : dayEntries.reduce((least, current) => current[1] < least[1] ? current : least)[0];

    const overdueRate = tasksWithDueDate === 0
      ? 0
      : (overdueTasks / tasksWithDueDate) * 100;
    const overdueScore = 100 - overdueRate;
    const productivityScore = totalTasks === 0
      ? 0
      : Math.round(completionRate * 0.7 + overdueScore * 0.3);

    res.status(200).json({
      totalTasks,
      completedTasks,
      incompleteTasks,
      completionRate,
      productivityScore,
      currentStreak: streak.currentStreak,
      longestStreak: streak.longestStreak,
      dailyBreakdown,
      completedByDay,
      priorityPerformance,
      overdueTasks,
      mostProductiveDay,
      leastProductiveDay
    });
  } catch (error) {
    console.error("Analytics error:", error);

    res.status(500).json({
      message: "Server error"
    });
  }
};

module.exports = {
  getAnalytics
};
