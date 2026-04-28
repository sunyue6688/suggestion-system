/**
 * localStorage 封装
 * 提供数据的增删改查接口
 */

const Storage = {
  // 存储 key
  KEYS: {
    COLLECTIONS: 'suggestion_collections',  // 征集列表
    CURRENT_ID: 'suggestion_current_id',     // 当前编辑的征集ID
    SUBMISSIONS: 'suggestion_submissions',
    REPORTS: 'suggestion_reports'
  },

  /**
   * 获取所有征集列表
   */
  getCollections() {
    const data = localStorage.getItem(this.KEYS.COLLECTIONS);
    return data ? JSON.parse(data) : [];
  },

  /**
   * 保存征集列表
   */
  saveCollections(collections) {
    localStorage.setItem(this.KEYS.COLLECTIONS, JSON.stringify(collections));
  },

  /**
   * 获取单个征集（别名，兼容旧代码）
   */
  getCollection(id) {
    const collections = this.getCollections();
    return collections.find(item => item.id === id);
  },

  /**
   * 别名方法，保持向后兼容
   */
  get(id) {
    return this.getCollection(id);
  },

  /**
   * 创建新征集
   */
  createCollection(data) {
    const collections = this.getCollections();
    const newCollection = {
      id: this.generateId(),
      ...data,
      status: 'draft',  // draft, published, ended
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    collections.push(newCollection);
    this.saveCollections(collections);
    return newCollection;
  },

  /**
   * 更新征集
   */
  updateCollection(id, data) {
    const collections = this.getCollections();
    const index = collections.findIndex(item => item.id === id);
    if (index === -1) return null;
    
    collections[index] = {
      ...collections[index],
      ...data,
      updatedAt: new Date().toISOString()
    };
    this.saveCollections(collections);
    return collections[index];
  },

  /**
   * 删除征集
   */
  deleteCollection(id) {
    const collections = this.getCollections();
    const filtered = collections.filter(item => item.id !== id);
    this.saveCollections(filtered);
    return filtered.length < collections.length;
  },

  /**
   * 设置当前编辑的征集ID
   */
  setCurrentId(id) {
    localStorage.setItem(this.KEYS.CURRENT_ID, id);
  },

  /**
   * 获取当前编辑的征集ID
   */
  getCurrentId() {
    return localStorage.getItem(this.KEYS.CURRENT_ID);
  },

  /**
   * 获取当前编辑的征集
   */
  getCurrentCollection() {
    const id = this.getCurrentId();
    return id ? this.getCollection(id) : null;
  },

  /**
   * 清除当前编辑状态
   */
  clearCurrentId() {
    localStorage.removeItem(this.KEYS.CURRENT_ID);
  },

  /**
   * 生成唯一ID
   */
  generateId() {
    return 'col_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
  },

  getSubmissions(campaignId) {
    const data = localStorage.getItem(this.KEYS.SUBMISSIONS);
    const all = data ? JSON.parse(data) : [];
    if (campaignId) return all.filter(s => s.campaignId === campaignId);
    return all;
  },

  saveSubmissions(submissions) {
    localStorage.setItem(this.KEYS.SUBMISSIONS, JSON.stringify(submissions));
  },

  addSubmission(data) {
    const all = this.getSubmissions();
    const submission = {
      id: 'sub_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9),
      ...data,
      submitTime: new Date().toISOString()
    };
    all.push(submission);
    this.saveSubmissions(all);
    return submission;
  },

  deleteSubmission(id) {
    const all = this.getSubmissions();
    this.saveSubmissions(all.filter(s => s.id !== id));
  },

  updateSubmission(id, data) {
    const all = this.getSubmissions();
    const idx = all.findIndex(s => s.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...data };
    this.saveSubmissions(all);
    return all[idx];
  },

  getReports(campaignId) {
    const data = localStorage.getItem(this.KEYS.REPORTS);
    const all = data ? JSON.parse(data) : [];
    if (campaignId) return all.filter(r => r.campaignId === campaignId);
    return all;
  },

  saveReport(report) {
    const all = this.getReports();
    all.push(report);
    localStorage.setItem(this.KEYS.REPORTS, JSON.stringify(all));
  },

  getReport(id) {
    const all = this.getReports();
    return all.find(r => r.id === id) || null;
  },

  deleteReport(id) {
    const all = this.getReports();
    localStorage.setItem(this.KEYS.REPORTS, JSON.stringify(all.filter(r => r.id !== id)));
  },

  /**
   * 清空所有数据（用于测试）
   */
  clearAll() {
    localStorage.removeItem(this.KEYS.COLLECTIONS);
    localStorage.removeItem(this.KEYS.CURRENT_ID);
    localStorage.removeItem(this.KEYS.SUBMISSIONS);
    localStorage.removeItem(this.KEYS.REPORTS);
  }
};

// 导出（兼容浏览器和 Node.js）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Storage;
}
