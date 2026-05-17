const app = getApp();
Page({
  data: {
    plan: null,
    days: [],
    yearMonth: '',
    totalActive: 0,
    weekdayLabels: ['日', '一', '二', '三', '四', '五', '六']
  },

  onLoad(options) {
    const plan = app.globalData.plans.find((item) => item.id === options.planId);
    if (!plan) {
      wx.showToast({ title: '未找到计划', icon: 'none' });
      return;
    }
    const enrichedPlan = {
      ...plan,
      frequencyLabel: app.formatFrequencyLabel(plan.frequency)
    };
    this.setData({ plan: enrichedPlan });
    this.refresh();
  },

  refresh() {
    const plan = this.data.plan;
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const { firstDay, total } = app.getMonthDays(year, month);
    const recordSet = app.getMonthRecordDates(plan.id, year, month);
    const days = [];
    for (let i = 0; i < firstDay; i += 1) {
      days.push({ blank: true });
    }
    let activeCount = 0;
    for (let day = 1; day <= total; day += 1) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const active = recordSet.has(dateStr);
      if (active) {
        activeCount += 1;
      }
      const intensity = active ? 0.25 + Math.min(plan.cost / 10, 0.55) : 0;
      days.push({ blank: false, label: day, active, intensity });
    }
    this.setData({
      days,
      yearMonth: `${year}年${month}月`,
      totalActive: activeCount
    });
  }
});
