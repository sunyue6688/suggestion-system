var MockData = {
  surnames: ['张','李','王','刘','陈','杨','赵','黄','周','吴','徐','孙','马','朱','胡','郭','林','何','高','罗','郑','梁','谢','宋','唐','韩','曹','许','邓','冯','彭','曾','萧','田','董','袁','潘','蒋','蔡','余','杜','叶','程','苏','魏','吕','丁','任','沈','姚','卢','姜','崔','钟','谭','陆','汪','范','廖','石','金','贾','夏','薛','雷','贺','龙','段'],
  ageGroups: ['18-25岁','26-35岁','36-45岁','46-55岁','56-65岁','65岁以上'],
  identities: ['社区居民','企业职工','个体经营者','公务员','教师','学生','退休人员','自由职业者','医务人员','科技工作者'],
  suggestionTopics: {
    '交通出行': ['建议增设公交线路，解决偏远小区出行难问题','希望优化交通信号灯配时，缓解早晚高峰拥堵','建议增加共享单车停放点，方便短距离出行','希望改善人行道无障碍设施，方便老人和残障人士','建议设置更多左转专用车道，提高路口通行效率'],
    '社区治理': ['建议加强社区垃圾分类宣传和督导','希望增加社区公共活动空间和设施','建议完善社区养老服务，增设日间照料中心','希望加强小区安全管理，增设监控设备','建议定期组织社区文化活动，增进邻里关系'],
    '教育文化': ['建议增加公立幼儿园学位供给','希望改善农村学校教学条件和师资力量','建议增设青少年校外活动场所','希望加强传统文化教育和传承','建议优化课后托管服务，减轻家长负担'],
    '医疗卫生': ['建议增设社区卫生服务中心','希望降低常用药品价格','建议完善医保异地结算流程','希望加强基层医疗机构建设','建议推广家庭医生签约服务'],
    '城市管理': ['建议加强城市绿化建设，增加口袋公园','希望改善背街小巷环境卫生','建议完善公共厕所布局和管理','希望加强施工工地噪音管理','建议优化城市排水系统，减少内涝']
  },
  positiveComments: ['非常满意当前的服务','希望能继续保持','建议推广到更多地区','效果显著值得肯定','群众反响良好'],
  improvementComments: ['还需要进一步加强管理','建议加大投入力度','希望能够持续推进','需要建立长效机制','建议定期评估效果'],

  generateSubmissions: function(campaignId, formFields, count) {
    var submissions = [];
    var topics = Object.keys(this.suggestionTopics);
    for (var i = 0; i < count; i++) {
      var formData = {};
      var daysAgo = Math.floor(Math.random() * 30);
      var submitDate = new Date();
      submitDate.setDate(submitDate.getDate() - daysAgo);
      var topic = topics[Math.floor(Math.random() * topics.length)];
      var suggestions = this.suggestionTopics[topic];
      var suggestion = suggestions[Math.floor(Math.random() * suggestions.length)];
      var givenNames = ['伟','芳','娜','秀英','敏','静','丽','强','磊','洋','艳','勇','军','杰','娟','涛','明','超','秀兰','霞','平','刚','桂英','文','云','建华','建国','建军','玉兰','秀珍','志强','建军','红梅','海燕','晓峰','思远','雨晴','子涵','梦琪','佳怡'];
      var fullName = this.surnames[Math.floor(Math.random() * this.surnames.length)] +
        givenNames[Math.floor(Math.random() * givenNames.length)] +
        (Math.random() > 0.4 ? givenNames[Math.floor(Math.random() * givenNames.length)] : '');

      formFields.forEach(function(field) {
        if (!field.enabled) return;
        var name = field.name;
        if (name.indexOf('姓名') !== -1 || name.indexOf('名字') !== -1) {
          formData[name] = fullName;
        } else if (name.indexOf('年龄') !== -1) {
          formData[name] = MockData.ageGroups[Math.floor(Math.random() * MockData.ageGroups.length)];
        } else if (name.indexOf('身份') !== -1 || name.indexOf('职业') !== -1) {
          formData[name] = MockData.identities[Math.floor(Math.random() * MockData.identities.length)];
        } else if (name.indexOf('电话') !== -1 || name.indexOf('手机') !== -1) {
          formData[name] = '1' + (3 + Math.floor(Math.random() * 7)) + String(Math.random()).substr(2, 9);
        } else if (name.indexOf('邮箱') !== -1 || name.indexOf('邮件') !== -1) {
          formData[name] = 'user' + Math.floor(Math.random() * 10000) + '@example.com';
        } else if (name.indexOf('建议') !== -1 || name.indexOf('内容') !== -1 || name.indexOf('意见') !== -1) {
          formData[name] = '【' + topic + '】' + suggestion + '。' + (Math.random() > 0.5 ? MockData.improvementComments[Math.floor(Math.random() * MockData.improvementComments.length)] : MockData.positiveComments[Math.floor(Math.random() * MockData.positiveComments.length)]);
        } else if (name.indexOf('地址') !== -1 || name.indexOf('地区') !== -1 || name.indexOf('区域') !== -1) {
          var districts = ['东城区','西城区','南城区','北城区','中心区','开发区','新城区','老城区'];
          formData[name] = districts[Math.floor(Math.random() * districts.length)];
        } else if (name.indexOf('日期') !== -1) {
          formData[name] = submitDate.toISOString().split('T')[0];
        } else {
          var genericValues = ['非常好','良好','一般','需要改进','满意'];
          formData[name] = genericValues[Math.floor(Math.random() * genericValues.length)];
        }
      });

      submissions.push({
        id: 'sub_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9) + i,
        campaignId: campaignId,
        submitTime: submitDate.toISOString(),
        formData: formData
      });
    }
    return submissions;
  },

  ensureMockData: function(campaignId) {
    var existing = Storage.getSubmissions(campaignId);
    if (existing.length > 0) return existing;

    var collection = Storage.getCollection(campaignId);
    if (!collection) return [];

    var config = collection.pageConfig || {};
    var fields = config.fields || [];
    if (fields.length === 0) return [];

    var count = 50 + Math.floor(Math.random() * 51);
    var mockSubmissions = this.generateSubmissions(campaignId, fields, count);

    var allSubmissions = Storage.getSubmissions();
    allSubmissions = allSubmissions.concat(mockSubmissions);
    Storage.saveSubmissions(allSubmissions);

    return mockSubmissions;
  }
};
