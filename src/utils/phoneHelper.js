class PhoneHelper {
  formatNumber(to) {
    if (to.startsWith("549") && to.length === 13) {
      return to.replace(/^549/, "54");
    }
    return to;
  }
}

export default new PhoneHelper();
