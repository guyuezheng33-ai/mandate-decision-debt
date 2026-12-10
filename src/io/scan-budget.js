'use strict';

/**
 * 项目页一次扫描"请求多少条"——只在这里写一次。
 *
 * 事故：界面写死 limit: 40，落地页与提交稿对外说 25，于是真机页脚印
 * `8 of 40 requested scanned`，落地页印 `Eight of twenty-five requested`，
 * 新加的导出件又照 payload 印 `asked for 40`。三个面各说各的数字。
 *
 * 所以 25 从文案搬到代码里当唯一常量：界面提交 payload 用它，REST 端口的默认值用它，
 * 落地页与提交稿的数字由 test/scan-budget.test.js 拿它去比。谁单方面改数字都会被闸门拒。
 *
 * 注意：这是"请求多少条"，不是"能读多少条"。REST 单次仍只读 8 条（REST_SCAN_CAP），
 * 两者一起才构成页脚那句话：8 of 25 requested scanned · REST caps at 8 per load。
 */
const PROJECT_SCAN_REQUEST = 25;

module.exports = { PROJECT_SCAN_REQUEST };