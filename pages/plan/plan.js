const app = getApp();

// 渐变色盘（24色均匀分布）
const GRADIENT_COLORS = (() => {
  const colors = [];
  for (let i = 0; i < 24; i++) {
    const hue = i * 15;
    // HSL to hex conversion
    const s = 0.7, l = 0.55;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((hue / 60) % 2 - 1));
    const m = l - c / 2;
    let r, g, b;
    if (hue < 60) { r = c; g = x; b = 0; }
    else if (hue < 120) { r = x; g = c; b = 0; }
    else if (hue < 180) { r = 0; g = c; b = x; }
    else if (hue < 240) { r = 0; g = x; b = c; }
    else if (hue < 300) { r = x; g = 0; b = c; }
    else { r = c; g = 0; b = x; }
    const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
    colors.push(`#${toHex(r)}${toHex(g)}${toHex(b)}`);
  }
  return colors;
})();

Page({
  data: {
    id: '',
    name: '',
    cost: '0.5',
    color: GRADIENT_COLORS[app.globalData.plans.length % 24],
    groupId: '',
    groupIndex: 0,
    newGroupName: '',
    frequencyType: 'daily',
    dayOfWeek: [1, 3, 5],
    monthlyIndex: 0,
    groups: [],
    gradientColors: GRADIENT_COLORS,
    colorIdx: app.globalData.plans.length % 24,
    frequencyOptions: [
      { label: '每天', value: 'daily' },
      { label: '每周', value: 'weekly' },
      { label: '每周几', value: 'weeklyDay' },
      { label: '每月几号', value: 'monthly' }
    ],
    weekdayOptions: [
      { label: '周日', value: '0' },
      { label: '周一', value: '1' },
      { label: '周二', value: '2' },
      { label: '周三', value: '3' },
      { label: '周四', value: '4' },
      { label: '周五', value: '5' },
      { label: '周六', value: '6' }
    ],
    monthlyOptions: Array.from({ length: 31 }, (_, i) => `${i + 1}号`),
    title: '新建计划'
  },

  onLoad(options) {
    const groups = app.globalData.groups || [];
    const groupIndex = groups.length ? 0 : -1;
    this.setData({
      groups,
      groupIndex,
      groupId: groups.length ? groups[0].id : '',
      title: '新建计划'
    });

    if (options.planId) {
      const plan = app.globalData.plans.find((item) => item.id === options.planId);
      if (plan) {
        const selectedIndex = groups.findIndex((group) => group.id === plan.groupId);
        const colorIdx = GRADIENT_COLORS.indexOf(plan.color);
        this.setData({
          id: plan.id,
          name: plan.name,
          cost: String(plan.cost || 0),
          color: plan.color || GRADIENT_COLORS[colorIdx >= 0 ? colorIdx : 0],
          groupId: plan.groupId,
          groupIndex: selectedIndex >= 0 ? selectedIndex : 0,
          newGroupName: '',
          frequencyType: plan.frequency?.type || 'daily',
          dayOfWeek: plan.frequency?.dayOfWeek || [1, 3, 5],
          monthlyIndex: plan.frequency?.dayOfMonth ? plan.frequency.dayOfMonth[0] - 1 : 0,
          colorIdx: colorIdx >= 0 ? colorIdx : 0,
          title: '编辑计划'
        });
      }
    }
  },

  handleNameInput(event) {
    this.setData({ name: event.detail.value });
  },

  handleGroupChange(event) {
    const index = event.detail.value;
    const group = this.data.groups[index] || {};
    this.setData({
      groupIndex: index,
      groupId: group.id || '',
      newGroupName: ''
    });
  },

  handleNewGroupInput(event) {
    this.setData({ newGroupName: event.detail.value });
  },

  handleFrequencyChange(event) {
    this.setData({ frequencyType: event.detail.value });
  },

  handleToggleWeekday(event) {
    const idx = Number(event.currentTarget.dataset.idx);
    const current = [...this.data.dayOfWeek];
    const pos = current.indexOf(idx);
    if (pos >= 0) current.splice(pos, 1);
    else current.push(idx);
    this.setData({ dayOfWeek: current.sort() });
  },

  handleMonthlyChange(event) {
    this.setData({ monthlyIndex: Number(event.detail.value) });
  },

  handleCostInput(event) {
    this.setData({ cost: event.detail.value });
  },

  handleColorSelect(event) {
    const idx = Number(event.currentTarget.dataset.idx);
    this.setData({ color: GRADIENT_COLORS[idx], colorIdx: idx });
  },

  handleSave() {
    const name = this.data.name.trim();
    if (!name) {
      wx.showToast({ title: '请输入计划名称', icon: 'none' });
      return;
    }

    // 检查计划名是否重复
    const duplicate = app.globalData.plans.find(p => p.name === name && p.id !== this.data.id);
    if (duplicate) {
      wx.showToast({ title: '计划名称已存在', icon: 'none' });
      return;
    }

    let groupId = this.data.groupId;
    const newGroupName = this.data.newGroupName.trim();
    if (newGroupName) {
      if (app.globalData.groups.some(g => g.name === newGroupName)) {
        wx.showToast({ title: '分组名称已存在，请从列表中选择', icon: 'none' });
        return;
      }
      const group = app.addGroup(newGroupName, this.data.color);
      groupId = group.id;
    }
    if (!groupId && this.data.groups.length) {
      groupId = this.data.groups[0].id;
    }

    const frequency = { type: this.data.frequencyType };
    if (this.data.frequencyType === 'weeklyDay') {
      frequency.dayOfWeek = this.data.dayOfWeek.length ? this.data.dayOfWeek : [1, 3, 5];
    }
    if (this.data.frequencyType === 'monthly') {
      frequency.dayOfMonth = [this.data.monthlyIndex + 1];
    }

    const plan = {
      id: this.data.id || app.generateId(),
      name,
      groupId,
      frequency,
      cost: Number(this.data.cost) || 0,
      color: this.data.color,
      createdAt: this.data.id ? app.globalData.plans.find((item) => item.id === this.data.id)?.createdAt || app.getToday() : app.getToday()
    };

    app.savePlan(plan);
    wx.showToast({ title: '计划已保存', icon: 'success' });
    wx.navigateBack();
  }
});
