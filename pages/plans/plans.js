const app = getApp();

Page({
  data: { groups: [] },

  onShow() { this.loadData(); },

  loadData() {
    const groups = app.globalData.groups.map(g => ({
      ...g,
      plans: app.globalData.plans.filter(p => p.groupId === g.id).map(p => ({
        ...p,
        frequencyLabel: app.formatFrequencyLabel(p.frequency),
        totalRecords: app.getPlanRecords(p.id).length,
        translateX: 0
      }))
    }));

    const ungrouped = app.globalData.plans.filter(p => !app.globalData.groups.some(g => g.id === p.groupId));
    if (ungrouped.length) {
      groups.push({
        id: 'ungrouped', name: '未分组', color: '#999999',
        plans: ungrouped.map(p => ({ ...p, frequencyLabel: app.formatFrequencyLabel(p.frequency), totalRecords: app.getPlanRecords(p.id).length, translateX: 0 }))
      });
    }
    this.setData({ groups });
  },

  findPlan(id) {
    for (let g = 0; g < this.data.groups.length; g++)
      for (let p = 0; p < this.data.groups[g].plans.length; p++)
        if (this.data.groups[g].plans[p].id === id) return { gIdx: g, pIdx: p };
    return null;
  },

  onTouchStart(e) {
    this._sx = e.touches[0].clientX;
    this._sy = e.touches[0].clientY;
    this._sid = e.currentTarget.dataset.id;
    this._moving = false;
    const d = {};
    for (let g = 0; g < this.data.groups.length; g++)
      for (let p = 0; p < this.data.groups[g].plans.length; p++)
        if (this.data.groups[g].plans[p].translateX < 0 && this.data.groups[g].plans[p].id !== this._sid)
          d[`groups[${g}].plans[${p}].translateX`] = 0;
    if (Object.keys(d).length) this.setData(d);
  },

  onTouchMove(e) {
    const dx = e.touches[0].clientX - this._sx;
    const dy = Math.abs(e.touches[0].clientY - this._sy);
    if (dy > Math.abs(dx) * 1.5 || Math.abs(dx) < 5) return;
    this._moving = true;
    const maxPx = 200 * wx.getSystemInfoSync().windowWidth / 750;
    const pos = this.findPlan(this._sid);
    if (pos) this.setData({ [`groups[${pos.gIdx}].plans[${pos.pIdx}].translateX`]: Math.max(-maxPx, Math.min(0, dx)) });
  },

  onTouchEnd() {
    if (!this._moving) return;
    const maxPx = 200 * wx.getSystemInfoSync().windowWidth / 750;
    const pos = this.findPlan(this._sid);
    if (!pos) return;
    const x = this.data.groups[pos.gIdx].plans[pos.pIdx].translateX || 0;
    this.setData({ [`groups[${pos.gIdx}].plans[${pos.pIdx}].translateX`]: x < -maxPx * 0.35 ? -maxPx : 0 });
  },

  handleOperate(e) {
    const { action, id } = e.currentTarget.dataset;
    const pos = this.findPlan(id);
    if (pos) this.setData({ [`groups[${pos.gIdx}].plans[${pos.pIdx}].translateX`]: 0 });
    switch (action) {
      case 'edit':
        wx.navigateTo({ url: `../plan/plan?planId=${id}` });
        break;
      case 'delete':
        const plan = app.globalData.plans.find(p => p.id === id);
        wx.showModal({
          title: '删除计划', content: `确认删除计划"${plan?.name}"及其所有打卡记录吗？`,
          success: (m) => { if (m.confirm) { app.deletePlan(id); this.loadData(); wx.showToast({ title: '已删除', icon: 'success' }); } }
        });
        break;
      case 'heatmap':
        wx.navigateTo({ url: `../heatmap/heatmap?planId=${id}` });
        break;
    }
  },

  handleAddPlan() { wx.navigateTo({ url: '../plan/plan' }); }
});