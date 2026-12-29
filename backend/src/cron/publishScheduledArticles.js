import schedule from 'node-schedule';
import { Op } from 'sequelize';
import { Article } from '../models/index.js';
import { nowVn } from '../helpers/vnTime.js';

export const publishDueArticles = async () => {
  const now = nowVn();
  const due = await Article.findAll({
    where: { status: 'scheduled', scheduled_at: { [Op.ne]: null, [Op.lte]: now } },
    attributes: ['id', 'title', 'scheduled_at'],
  });
  if (!due.length) return 0;

  for (const a of due) {
    await Article.update(
      { status: 'published', is_active: true, published_at: a.scheduled_at || now },
      { where: { id: a.id } },
    );
    console.log(`🗞️  [bài viết] Đăng theo lịch: #${a.id} ${a.title}`);
  }
  return due.length;
};

export const startPublishScheduledArticlesScheduler = () => {
  schedule.scheduleJob('*/5 * * * *', async () => {
    try {
      await publishDueArticles();
    } catch (e) {
      console.error('❌ [bài viết] Cron đăng theo lịch lỗi:', e.message);
    }
  });
  console.log('🗞️  Cron đăng bài theo lịch: mỗi 5 phút');
};

export default { publishDueArticles, startPublishScheduledArticlesScheduler };
