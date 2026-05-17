const app = getApp();

Page({
  data: {
    year: 0, month: 0, days: [], records: {}, plans: [],
    selectedDate: null, showDateDetail: false, dateRecords: [],
    availablePlans: [], showConfirmModal: false, backfillPlan: null
  },

  onShow() {
    const d = new Date();
    this.setData({ year: d.getFullYear(), month: d.getMonth() });
    this.refresh();
  },

  refresh() {
    const { year, month } = this.data;
    this.setData({
      monthText: `${year}年${month + 1}月`,
      days: app.generateCalendarDays(year, month, (dateStr) => {
        const records = app.getRecordsByDate(dateStr);
        const past = dateStr < app.getToday();
        return {
          records,
          hasRecords: records.length > 0,
          canBackfill: past && app.globalData.plans.some(p => app.isPlanDue(p, dateStr) && !app.isRecordExists(p.id, dateStr))
        };
      }),
      records: app.getRecordsMap()
    });
  },

  goMonth(delta) {
    const { year, month } = this.data;
    const nav = app.getMonthNav(year, month, delta);
    this.setData({ year: nav.year, month: nav.month });
    this.refresh();
  },

  handlePrevMonth() { this.goMonth(-1); },
  handleNextMonth() { this.goMonth(1); },

  handleDateClick(e) {
    const date = e.currentTarget.dataset.date;
    if (date >= app.getToday()) {
      return wx.showToast({ title: '只能补签历史日期', icon: 'none' });
    }
    const duePlans = app.globalData.plans.filter(p => app.isPlanDue(p, date));
    const unchecked = duePlans.filter(p => !app.isRecordExists(p.id, date));
    if (!unchecked.length) {
      return wx.showToast({ title: '当日已全部打卡', icon: 'none' });
    }
    this.tempSelectedDate = date;
    this.setData({
      selectedDate: date, showDateDetail: true,
      dateRecords: app.getRecordsByDate(date),
      availablePlans: unchecked
    });
  },

  handleSelectPlan(e) {
    const plan = app.globalData.plans.find(p => p.id === e.currentTarget.dataset.id);
    if (!plan) return wx.showToast({ title: '未找到该计划', icon: 'none' });
    this.tempBackfillPlan = plan;
    this.setData({ backfillPlan: plan, selectedDate: this.tempSelectedDate, showConfirmModal: true });
  },

  confirmBackfill() {
    const plan = this.tempBackfillPlan || this.data.backfillPlan;
    const date = this.tempSelectedDate || this.data.selectedDate;
    if (!plan) return wx.showToast({ title: '请选择要补签的计划', icon: 'none' });
    if (!date) return wx.showToast({ title: '请选择补签日期', icon: 'none' });
    app.addRecord(plan.id, date);
    this.setData({ showConfirmModal: false, showDateDetail: false, selectedDate: null, dateRecords: [], availablePlans: [], backfillPlan: null });
    setTimeout(() => { this.refresh(); wx.showToast({ title: '补签成功', icon: 'success' }); }, 200);
  },

  cancelBackfill() { this.setData({ showConfirmModal: false, backfillPlan: null }); },
  closeDateDetail() { this.setData({ showDateDetail: false, selectedDate: null, dateRecords: [], availablePlans: [], backfillPlan: null }); }
});