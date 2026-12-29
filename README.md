# Sequential Functional-Difficulty Risk Assessment Prototype

**Research Demonstrator Artifact · For research review only.** Do not use these outputs to make care decisions. An orange `SYNTHETIC_DEMO_PRE_RELEASE` banner means the parameters are synthetic. In a verified parameter release, the web models are refitted across all six cohorts with a newly selected common question sequence and reference profiles. They differ from the six leave-one-cohort-out (LOCO) evaluation models in the study. The LOCO results do not establish independent clinical validation of this web artifact.

The outcome is **newly reported difficulty with medication management, managing money, or shopping at the next scheduled assessment**. The three modeled states are continued independence in these activities (I), newly reported difficulty in at least one activity (B), and death before that assessment (D).

## Try the prototype

1. Keep the folder intact and open **index.html** in a current desktop or mobile browser. Switch between English and 简体中文 at any time. No build tools, package manager, account, or backend are required.
2. Choose a fictional example or enter synthetic chart details. The study population requires age 45 or older, at least two diagnosed chronic conditions, self-response without a proxy, and baseline independence in all three activities. Confirm the last two items explicitly. The **Outside Validated Study Population** warning blocks routine assessment output when any condition fails.
3. Start with the chart at Step 0. FT-PrivAFA and CatBoost share an ordered sequence of up to three questions. Examples supply inputs only. The loaded model and entered responses determine the color and stopping step. A refusal consumes one attempt.
4. Green and Red stop the main path. Amber may request another response or end with uncertainty. **Research comparison · Ask all three** uses the responses already given and only the additional answers or refusals you explicitly enter. Unasked answers are never inferred from the example.

## Interpret the output

- **Green** — Low-priority model output: routine monitoring (individual risk is not excluded).
- **Red** — Elevated-priority model output: consider reviewing everyday functional difficulties and available support per local workflow (not an acute emergency or imminent death diagnosis).
- **Review items** — Clarify which activities are difficult, check the family and community support actually available, and arrange reassessment according to local procedures.

**Six-cohort reference (HRS/ELSA/SHARE/CHARLS/KLoSA/MHAS)** is the pooled profile. The other six profiles refer to individual study cohorts, including **Korea cohort reference · KLoSA** and **Mexico cohort reference · MHAS**. These labels describe the data source and imply no population-wide representativeness.

The `q_scope` field records how the class-specific conformal thresholds across the question sequence were derived for each engine.

- `pooled_global_reference` uses the pooled household representatives.
- `cohort_specific` uses that cohort's representatives when each of the three outcome classes has at least 25 representatives.
- `pooled_intercept_shifted_reference_no_local_coverage_guarantee` applies the selected cohort's intercept adjustments to the pooled representatives and recomputes the quantiles on that same probability scale. This fallback carries no automatic local path coverage guarantee.

In the synthetic demo, the Korea and Mexico profiles illustrate the fallback with fictitious data. Their settings reveal nothing about actual cohort support.

Nominal class coverage does not guarantee an individual's outcome or estimate the event rate among Green results. A historical calibration cutoff, such as the 80th percentile, cannot guarantee that exactly 20% of a new clinic population will exceed it. Actual allocation requires local ranking or an independently validated capacity rule.

## Review and privacy

- Append **?anon=1** to display **Anonymous Peer-Review Demonstration Copy** and hide external repository links. For blinded review, share an anonymous local copy. A URL can identify the hosting account.
- Append **?selftest=1** or **?anon=1&selftest=1** to check both engines at all four steps against 32 deterministic synthetic test vectors. These checks assess numerical agreement and stopping behavior.
- The browser computes locally without transmitting or saving chart entries. When hosted, the page requests two static JSON files from the same origin. A host may log ordinary asset requests. Direct opening from disk uses the matching **assets/offline_data.js**. Keep both representations synchronized. Printing or saving a PDF creates a separate copy.
- Publication requires a verified parameter release, explicit local authorization and a successful privacy audit.

## 功能困难风险顺序评估原型

**研究演示制品（Research Demonstrator Artifact），仅供科研评审，请勿用于临床决策。** 橙色横幅表示当前使用合成参数。正式放行版本使用六队列联合重拟合的网页模型、重新选择的统一问题顺序及参考配置。论文中的六次留一队列（LOCO）评估使用不同的模型，其结果不能证明网页制品已经过独立临床验证。

研究结局为**下一计划访视新报告的服药管理、理财或购物困难**。模型区分三种状态，分别为三项活动均保持独立（I）、至少一项新报告困难（B）和该次访视前死亡（D）。

### 操作与适用范围

1. 保留完整目录，在电脑或手机浏览器中直接打开 **index.html**。无需安装工具或登录，可随时切换中英文。
2. 选择虚构示例或录入合成病历。主研究要求年龄至少 45 岁、已确诊慢病至少 2 种，并明确确认本人亲自作答（非代理）和基线服药管理、理财与购物三项均能独立完成、无现有困难。任一条件不满足时，页面显示**超出主研究验证适用人群**并阻断常规评估输出。
3. 从第 0 步病历评估开始。FT-PrivAFA 与 CatBoost 使用相同顺序的至多三道追问。合成病例仅提供输入，灯号与停止步数由当前模型和实际回答实时计算。拒答也占一次追问。
4. 绿灯和红灯结束主路径，黄灯可能继续追问或以不确定状态结束。“问满三题”研究对照只使用已作答内容及用户在页面上明确补充的回答或拒答，不读取未问答案。

### 结果与参考配置

- **绿灯**表示模型输出优先级较低，可常规监测，仍不能排除个体风险。
- **红灯**表示模型输出优先级较高，可按本地流程复核日常功能困难和可用支持。该结果不能诊断当前急症或即将死亡。
- **复评核查项**包括核实服药管理、理财或购物的具体困难，了解家庭和社区实际可提供的支持，按本地卫生服务流程安排后续复评。

**六队列参考配置（HRS/ELSA/SHARE/CHARLS/KLoSA/MHAS）**使用合并参考池。其余六种配置分别对应各研究队列，包括**韩国队列参考配置 · KLoSA**和**墨西哥队列参考配置 · MHAS**。队列来源不能代表整个地区的人群。

各引擎分别记录保形分位数来源。六队列配置使用合并家庭代表池。单队列代表池三类各有至少 25 名代表时，采用队列专属分位数。任一类不足 25 名时，先对合并代表池应用该队列的截距平移，再在同一概率尺度上重算参考分位数。**该配置采用截距平移参考分位数，不自动保留当地路径覆盖保证。**

合成版用韩国与墨西哥配置演示参考池回退，不代表真实队列的样本支持情况。

名义类覆盖率无法保证个体结局，也不能解释为绿灯组事件率。历史校准池第 80 百分位等参考切点不能保证新门诊恰好选中 20% 的人。实际容量分配需根据当地候选人群排序，或使用经独立验证的容量规则。

### 匿名评审与隐私

网址末尾添加 **?anon=1** 可显示匿名评审标识并隐藏外部仓库链接。网址本身可能暴露托管账户，双盲评审宜使用匿名本地副本。添加 **?selftest=1** 或 **?anon=1&selftest=1** 可用 32 组固定合成向量核对两套引擎四步推理的数值和停止行为。

输入仅在页面内存中处理，应用不上传或保存病历。托管服务可能记录静态资源请求。网页托管版使用两个同源 JSON 文件，本地直开版使用内容同步的 **assets/offline_data.js**。打印件与 PDF 需另行保管。公开发布前须完成正式参数核验、本地人工放行及隐私审计。
