/**
 * localStorage 封装
 * 提供数据的增删改查接口
 */

const Storage = {
  // 存储 key
  KEYS: {
    COLLECTIONS: 'suggestion_collections',  // 征集列表
    CURRENT_ID: 'suggestion_current_id'     // 当前编辑的征集ID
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

  /**
   * 清空所有数据（用于测试）
   */
  clearAll() {
    localStorage.removeItem(this.KEYS.COLLECTIONS);
    localStorage.removeItem(this.KEYS.CURRENT_ID);
  }
};

// 导出（兼容浏览器和 Node.js）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Storage;
}
