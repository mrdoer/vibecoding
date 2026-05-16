Page({
  data: {
    result: '点击按钮试试'
  },
  onTapButton() {
    this.setData({
      result: '按钮已点击！'
    });
  }
});
