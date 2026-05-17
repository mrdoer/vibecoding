const app = getApp();

Page({
  data: { groups: [], newGroupName: '', showAddModal: false, editingGroup: null, showEditModal: false },

  onShow() { this.loadGroups(); },

  loadGroups() { this.setData({ groups: app.globalData.groups }); },

  handleAddGroup() { this.setData({ showAddModal: true, newGroupName: '', editingGroup: null }); },

  handleEditGroup(e) {
    const group = app.globalData.groups.find(g => g.id === e.currentTarget.dataset.id);
    if (group) this.setData({ showEditModal: true, editingGroup: { ...group }, newGroupName: group.name });
  },

  handleDeleteGroup(e) {
    const group = app.globalData.groups.find(g => g.id === e.currentTarget.dataset.id);
    wx.showModal({
      title: '删除分组',
      content: `确认删除分组"${group?.name}"吗？该分组内的计划将设置为默认分组。`,
      success: (m) => {
        if (!m.confirm) return;
        app.deleteGroup(group.id);
        this.loadGroups();
        wx.showToast({ title: '分组已删除', icon: 'success' });
      }
    });
  },

  confirmAddGroup() {
    const name = this.data.newGroupName.trim();
    if (!name) return wx.showToast({ title: '请输入分组名称', icon: 'none' });
    if (app.globalData.groups.some(g => g.name === name)) return wx.showToast({ title: '分组名称已存在', icon: 'none' });
    app.addGroup(name);
    this.setData({ showAddModal: false });
    this.loadGroups();
    wx.showToast({ title: '分组已添加', icon: 'success' });
  },

  confirmEditGroup() {
    const { newGroupName, editingGroup } = this.data;
    const name = newGroupName.trim();
    if (!name) return wx.showToast({ title: '请输入分组名称', icon: 'none' });
    if (app.globalData.groups.some(g => g.name === name && g.id !== editingGroup.id)) return wx.showToast({ title: '分组名称已存在', icon: 'none' });
    const group = app.globalData.groups.find(g => g.id === editingGroup.id);
    if (group) { group.name = name; app.persistStorage(); }
    this.setData({ showEditModal: false });
    this.loadGroups();
    wx.showToast({ title: '分组已更新', icon: 'success' });
  },

  cancelAdd() { this.setData({ showAddModal: false }); },
  cancelEdit() { this.setData({ showEditModal: false }); },
  onGroupNameInput(e) { this.setData({ newGroupName: e.detail.value }); }
});