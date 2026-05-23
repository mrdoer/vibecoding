const app = getApp();
const SWIPE_WIDTH = 320;
let screenWidth = 375;

const CELEBRATION_EMOJIS = ['🎉', '🎊', '✨', '🥳', '💪', '🎈', '🌟', '🏆', '⭐', '🔥', '💯', '👏'];
let celebrationIdCounter = 0;

Page({
  data: { groups: [], duePlans: [], totalStats: { planCount: 0, dueCount: 0, overallRate: 0 }, showSettingsModal: false, celebrationsMap: {} },

  onLoad() {
    screenWidth = wx.getSystemInfoSync().windowWidth;
  },

  onShow() { this.refresh(); },

  refresh() {
    const today = app.getToday();
    const annotatedPlans = app.globalData.plans.map((plan) => ({
      ...plan,
      due: app.isPlanDue(plan, today),
      checked: app.isRecordExists(plan.id, today),
      streak: app.getStreak(plan),
      completionRate: app.getCompletionRate(plan, 30),
      frequencyLabel: app.formatFrequencyLabel(plan.frequency),
      translateX: 0
    }));

    const duePlans = annotatedPlans.filter((p) => p.due);
    const groups = app.globalData.groups.map((g) => ({ ...g, plans: annotatedPlans.filter((p) => p.groupId === g.id && p.due) })).filter(g => g.plans.length);

    const ungrouped = annotatedPlans.filter((p) => !app.globalData.groups.some((g) => g.id === p.groupId) && p.due);
    if (ungrouped.length) groups.push({ id: 'ungrouped', name: '未分组', color: '#999999', plans: ungrouped });

    const expectedCount = app.globalData.plans.reduce((s, p) => s + app.getPastExpectedCount(p, 30), 0);
    const actualCount = app.globalData.plans.reduce((sum, plan) => {
      const set = app.getRecordDates(plan.id);
      for (let i = 0; i < 30; i++) {
        const d = app.getDateOffset(today, -i);
        if (app.isPlanDue(plan, d) && set.has(d)) sum++;
      }
      return sum;
    }, 0);

    this.setData({ groups, duePlans, totalStats: { planCount: annotatedPlans.length, dueCount: duePlans.length, overallRate: expectedCount ? Math.round(actualCount / expectedCount * 100) : 0 } });
  },

  showCelebration(planId) {
    const emojis = [];
    const id = 'cel_' + (++celebrationIdCounter);
    emojis.push({
      id,
      emoji: CELEBRATION_EMOJIS[Math.floor(Math.random() * CELEBRATION_EMOJIS.length)],
      x: 35 + Math.random() * 30,
      delay: 0,
      duration: 0.8 + Math.random() * 0.3,
      size: 48 + Math.floor(Math.random() * 20),
      rotate: -15 + Math.random() * 30
    });
    const key = `celebrationsMap.${planId}`;
    this.setData({ [key]: emojis });
    // 动画结束后自动清除
    setTimeout(() => {
      this.setData({ [key]: [] });
    }, 1200);
  },

  handleCheckIn(e) {
    const id = e.currentTarget.dataset.id;
    if (this._moving) return; // 滑动操作不触发打卡
    const pos = this.findPlanInGroups(id);
    if (pos && this.data.groups[pos.gIdx].plans[pos.pIdx].translateX < 0) return;
    const plan = app.globalData.plans.find((p) => p.id === id);
    const today = app.getToday();
    if (!plan || !app.isPlanDue(plan, today)) return;
    if (app.isRecordExists(id, today)) return;
    app.addRecord(id, today);
    this.showCelebration(id);
    this.refresh();
  },

  // 左滑手势
  findPlanInGroups(id) {
    for (let g = 0; g < this.data.groups.length; g++) {
      for (let p = 0; p < this.data.groups[g].plans.length; p++) {
        if (this.data.groups[g].plans[p].id === id) return { gIdx: g, pIdx: p };
      }
    }
    return null;
  },

  onTouchStart(e) {
    this._sx = e.touches[0].clientX;
    this._sy = e.touches[0].clientY;
    this._sid = e.currentTarget.dataset.id;
    this._moving = false;
    // 关闭其他已展开的卡片
    const closeData = {};
    for (let g = 0; g < this.data.groups.length; g++) {
      for (let p = 0; p < this.data.groups[g].plans.length; p++) {
        const pl = this.data.groups[g].plans[p];
        if (pl.translateX < 0 && pl.id !== this._sid) {
          closeData[`groups[${g}].plans[${p}].translateX`] = 0;
        }
      }
    }
    if (Object.keys(closeData).length) this.setData(closeData);
  },

  onTouchMove(e) {
    const dx = e.touches[0].clientX - this._sx;
    const dy = Math.abs(e.touches[0].clientY - this._sy);
    if (dy > Math.abs(dx) * 1.5) return;
    if (Math.abs(dx) < 5) return;
    this._moving = true;
    const maxPx = SWIPE_WIDTH * screenWidth / 750;
    const x = Math.max(-maxPx, Math.min(0, dx));
    const pos = this.findPlanInGroups(this._sid);
    if (pos) this.setData({ [`groups[${pos.gIdx}].plans[${pos.pIdx}].translateX`]: x });
  },

  onTouchEnd(e) {
    if (!this._moving) return;
    const maxPx = SWIPE_WIDTH * screenWidth / 750;
    const pos = this.findPlanInGroups(this._sid);
    if (!pos) return;
    const plan = this.data.groups[pos.gIdx].plans[pos.pIdx];
    const x = plan.translateX || 0;
    const key = `groups[${pos.gIdx}].plans[${pos.pIdx}].translateX`;
    this.setData({ [key]: x < -maxPx * 0.35 ? -maxPx : 0 });
  },

  handleOperate(e) {
    const { action, id } = e.currentTarget.dataset;
    // 关闭滑动
    for (let g = 0; g < this.data.groups.length; g++) {
      for (let p = 0; p < this.data.groups[g].plans.length; p++) {
        if (this.data.groups[g].plans[p].id === id) {
          this.setData({ [`groups[${g}].plans[${p}].translateX`]: 0 });
          break;
        }
      }
    }
    const today = app.getToday();
    switch (action) {
      case 'undo':
        app.removeRecord(id, today) ? (wx.showToast({ title: '已撤销', icon: 'success' }), this.refresh()) : wx.showToast({ title: '尚未打卡', icon: 'none' });
        break;
      case 'edit':
        wx.navigateTo({ url: `../plan/plan?planId=${id}` });
        break;
      case 'delete':
        wx.showModal({
          title: '删除计划', content: '确认删除该计划及其打卡记录吗？',
          success: (m) => { if (m.confirm) { app.deletePlan(id); this.refresh(); wx.showToast({ title: '已删除', icon: 'success' }); } }
        });
        break;
      case 'heatmap':
        wx.navigateTo({ url: `../heatmap/heatmap?planId=${id}` });
        break;
    }
  },

  handleSettings() { this.setData({ showSettingsModal: true }); },
  handleCloseSettings() { this.setData({ showSettingsModal: false }); },
  preventModalClose() { },

  handleManageGroups() { wx.navigateTo({ url: '/pages/groups/groups' }); this.handleCloseSettings(); },
  handleManagePlans() { wx.navigateTo({ url: '/pages/plans/plans' }); this.handleCloseSettings(); },
  handleBackfillRecords() { wx.navigateTo({ url: '/pages/backfill/backfill' }); this.handleCloseSettings(); },
  handleViewHistory() { wx.navigateTo({ url: '/pages/history/history' }); this.handleCloseSettings(); },
  handleViewHeatmap() { wx.navigateTo({ url: '/pages/heatmap/heatmap' }); this.handleCloseSettings(); },
  handleAddPlan() { wx.navigateTo({ url: '../plan/plan' }); }
});
