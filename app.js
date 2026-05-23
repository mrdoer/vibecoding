const STORAGE_KEY = 'vibecoding_checkin_data';

const DEFAULT_GROUPS = [
  { id: 'g1', name: '健康', color: '#4caf50' },
  { id: 'g2', name: '学习', color: '#2196f3' },
  { id: 'g3', name: '习惯', color: '#ff9800' }
];

const DEFAULT_PLANS = [
  {
    id: 'plan-001',
    name: '早起读书',
    groupId: 'g2',
    frequency: { type: 'daily' },
    cost: 0.5,
    color: '#4caf50',
    createdAt: '2026-01-01'
  },
  {
    id: 'plan-002',
    name: '周一三五跑步',
    groupId: 'g1',
    frequency: { type: 'weeklyDay', dayOfWeek: [1, 3, 5] },
    cost: 1.0,
    color: '#ff5722',
    createdAt: '2026-01-01'
  }
];

const DEFAULT_RECORDS = [];

App({
  globalData: {
    groups: [],
    plans: [],
    records: []
  },

  onLaunch() {
    this.loadStorage();
  },

  loadStorage() {
    const storage = wx.getStorageSync(STORAGE_KEY);
    if (storage && Array.isArray(storage.groups) && Array.isArray(storage.plans) && Array.isArray(storage.records)) {
      this.globalData.groups = storage.groups;
      this.globalData.plans = storage.plans;
      this.globalData.records = storage.records;
    } else {
      this.globalData.groups = DEFAULT_GROUPS;
      this.globalData.plans = DEFAULT_PLANS;
      this.globalData.records = DEFAULT_RECORDS;
      this.persistStorage();
    }
  },

  persistStorage() {
    wx.setStorageSync(STORAGE_KEY, {
      groups: this.globalData.groups,
      plans: this.globalData.plans,
      records: this.globalData.records
    });
  },

  generateId() {
    return 'id_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  },

  formatDate(date) {
    const dt = typeof date === 'string' ? this.parseDate(date) : new Date(date);
    const year = dt.getFullYear();
    const month = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  parseDate(dateStr) {
    if (typeof dateStr !== 'string') {
      return new Date(dateStr);
    }
    const parts = dateStr.split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  },

  getToday() {
    return this.formatDate(new Date());
  },

  getDateOffset(dateStr, offset) {
    const date = this.parseDate(dateStr);
    date.setDate(date.getDate() + offset);
    return this.formatDate(date);
  },

  getDayLabels() {
    return ['日', '一', '二', '三', '四', '五', '六'];
  },

  formatFrequencyLabel(frequency) {
    if (!frequency || !frequency.type) return '未设置';
    switch (frequency.type) {
      case 'daily':
        return '每天';
      case 'weekly':
        return '每周';
      case 'weeklyDay':
        return `每周${frequency.dayOfWeek
          .map((d) => this.getDayLabels()[d])
          .join('、')}`;
      case 'monthly':
        return `每月${frequency.dayOfMonth.join('、')}号`;
      default:
        return '未设置';
    }
  },

  isPlanDue(plan, dateStr) {
    const date = this.parseDate(dateStr);
    const dayOfWeek = date.getDay();
    const dayOfMonth = date.getDate();
    const frequency = plan.frequency || { type: 'daily' };
    switch (frequency.type) {
      case 'daily':
        return true;
      case 'weekly': {
        const created = this.parseDate(plan.createdAt || dateStr);
        return created.getDay() === dayOfWeek;
      }
      case 'weeklyDay':
        return Array.isArray(frequency.dayOfWeek) && frequency.dayOfWeek.includes(dayOfWeek);
      case 'monthly':
        return Array.isArray(frequency.dayOfMonth) && frequency.dayOfMonth.includes(dayOfMonth);
      default:
        return false;
    }
  },

  isRecordExists(planId, dateStr) {
    return this.globalData.records.some((record) => record.planId === planId && record.date === dateStr);
  },

  addRecord(planId, dateStr) {
    if (!this.isRecordExists(planId, dateStr)) {
      this.globalData.records.push({
        id: this.generateId(),
        planId,
        date: dateStr
      });
      this.persistStorage();
    }
  },

  removeRecord(planId, dateStr) {
    const index = this.globalData.records.findIndex((record) => record.planId === planId && record.date === dateStr);
    if (index >= 0) {
      this.globalData.records.splice(index, 1);
      this.persistStorage();
      return true;
    }
    return false;
  },

  savePlan(plan) {
    const index = this.globalData.plans.findIndex((item) => item.id === plan.id);
    if (index >= 0) {
      this.globalData.plans[index] = plan;
    } else {
      this.globalData.plans.push(plan);
    }
    this.persistStorage();
  },

  deletePlan(planId) {
    this.globalData.plans = this.globalData.plans.filter((plan) => plan.id !== planId);
    this.globalData.records = this.globalData.records.filter((record) => record.planId !== planId);
    this.persistStorage();
  },

  addGroup(name, color) {
    const palette = ['#4caf50', '#2196f3', '#ff9800', '#e91e63', '#9c27b0', '#00bcd4', '#ff5722', '#607d8b', '#3f51b5', '#8bc34a', '#ffeb3b', '#795548'];
    const randomColor = palette[Math.floor(Math.random() * palette.length)];
    const group = {
      id: this.generateId(),
      name,
      color: color || randomColor
    };
    this.globalData.groups.push(group);
    this.persistStorage();
    return group;
  },

  deleteGroup(groupId) {
    // 删除分组
    this.globalData.groups = this.globalData.groups.filter((group) => group.id !== groupId);
    
    // 将该分组内的计划设置为默认分组
    const defaultGroupId = 'g1'; // 默认分组ID
    this.globalData.plans.forEach((plan) => {
      if (plan.groupId === groupId) {
        plan.groupId = defaultGroupId;
      }
    });
    
    this.persistStorage();
  },

  getPlanRecords(planId) {
    return this.globalData.records.filter((record) => record.planId === planId);
  },

  getRecordDates(planId) {
    return new Set(this.getPlanRecords(planId).map((record) => record.date));
  },

  // 获取指定日期的所有记录
  getRecordsByDate(dateStr) {
    const dayRecords = this.globalData.records.filter((record) => record.date === dateStr);
    return dayRecords.map((record) => {
      const plan = this.globalData.plans.find((p) => p.id === record.planId);
      return plan ? { ...plan, recordId: record.id } : null;
    }).filter(Boolean);
  },

  getPastExpectedCount(plan, days = 30) {
    const today = this.getToday();
    let count = 0;
    for (let i = 0; i < days; i += 1) {
      const date = this.getDateOffset(today, -i);
      if (this.isPlanDue(plan, date)) {
        count += 1;
      }
    }
    return count;
  },

  getCompletionRate(plan, days = 30) {
    const expected = this.getPastExpectedCount(plan, days);
    if (expected === 0) {
      return 0;
    }
    const today = this.getToday();
    const recordSet = this.getRecordDates(plan.id);
    let actual = 0;
    for (let i = 0; i < days; i += 1) {
      const date = this.getDateOffset(today, -i);
      if (this.isPlanDue(plan, date) && recordSet.has(date)) {
        actual += 1;
      }
    }
    return Math.round((actual / expected) * 100);
  },

  getStreak(plan) {
    const today = this.getToday();
    const recordSet = this.getRecordDates(plan.id);
    let streak = 0;
    let offset = 0;
    while (offset < 90) {
      const date = this.getDateOffset(today, -offset);
      if (!this.isPlanDue(plan, date)) {
        offset += 1;
        continue;
      }
      if (recordSet.has(date)) {
        streak += 1;
        offset += 1;
        continue;
      }
      break;
    }
    return streak;
  },

  getMonthDays(year, month) {
    const firstDay = new Date(year, month - 1, 1).getDay();
    const total = new Date(year, month, 0).getDate();
    return { firstDay, total };
  },

  getMonthRecordDates(planId, year, month) {
    const prefix = `${year}-${String(month).padStart(2, '0')}-`;
    return new Set(
      this.globalData.records
        .filter((record) => record.planId === planId && record.date.startsWith(prefix))
        .map((record) => record.date)
    );
  },

  // 共享日历方法：生成6周日历数据
  generateCalendarDays(year, month, extraDayFn) {
    const startDate = new Date(year, month, 1);
    startDate.setDate(startDate.getDate() - startDate.getDay());
    const days = [];
    const cur = new Date(startDate);
    for (let w = 0; w < 6; w++) {
      const week = [];
      for (let d = 0; d < 7; d++) {
        const dateStr = this.formatDate(cur);
        const base = {
          date: dateStr,
          day: cur.getDate(),
          isCurrentMonth: cur.getMonth() === month,
          isToday: dateStr === this.getToday()
        };
        week.push(extraDayFn ? { ...base, ...extraDayFn(dateStr, cur) } : base);
        cur.setDate(cur.getDate() + 1);
      }
      days.push(week);
    }
    return days;
  },

  // 获取月切换数据
  getMonthNav(year, month, direction) {
    const newMonth = month + direction;
    if (newMonth < 0) return { year: year - 1, month: 11 };
    if (newMonth > 11) return { year: year + 1, month: 0 };
    return { year, month: newMonth };
  },

  // 获取日期记录映射
  getRecordsMap() {
    const map = {};
    this.globalData.records.forEach(r => {
      if (!map[r.date]) map[r.date] = [];
      const plan = this.globalData.plans.find(p => p.id === r.planId);
      if (plan) map[r.date].push({ ...plan, recordId: r.id });
    });
    return map;
  }
});