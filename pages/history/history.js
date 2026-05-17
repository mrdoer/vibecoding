const app = getApp();

Page({
  data: {
    year: 0, month: 0, days: [], records: {},
    selectedDate: null, showDateDetail: false, dateRecords: []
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
        return { records, hasRecords: records.length > 0 };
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
    this.setData({
      selectedDate: date, showDateDetail: true,
      dateRecords: this.data.records[date] || []
    });
  },

  closeDateDetail() { this.setData({ showDateDetail: false, selectedDate: null, dateRecords: [] }); },

  handleUndoRecord(e) {
    const { recordId, date } = e.currentTarget.dataset;
    wx.showModal({
      title: '撤销打卡', content: '确认撤销这条打卡记录吗？',
      success: (m) => {
        if (!m.confirm) return;
        app.globalData.records = app.globalData.records.filter(r => r.id !== recordId);
        app.persistStorage();
        this.refresh();
        this.closeDateDetail();
        wx.showToast({ title: '已撤销打卡', icon: 'success' });
      }
    });
  }
});