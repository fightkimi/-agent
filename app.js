/* ============================================
   GameForge AI — Interactive Prototype
   ============================================ */

// ---- State ----
const state = {
    currentPhase: 0,
    p0ConversationStep: 0,
    p1ConversationStep: 0,
    p1DimensionsDone: 0,
    pendingFiles: [],  // files waiting to be sent with next message
    ideaData: {
        summary: '',
        tags: [],
        references: '',
        excitement: '',
    },
    conceptData: {
        experience: '',
        position: '',
        boundary: '',
        success: '',
    },
    features: [],
    activeModuleIndex: 0,
};

// ---- Phase Navigation ----
function initPhaseIndicator() {
    const indicator = document.getElementById('navPhaseIndicator');
    const labels = ['灵感捕捉', '概念澄清', '功能拆解', '需求细化', '评审预检'];
    indicator.innerHTML = labels.map((label, i) => 
        `<div class="phase-dot ${i === 0 ? 'active' : ''}" data-label="${label}" data-phase="${i}" onclick="goToPhase(${i})"></div>`
    ).join('');
}

function goToPhase(phase) {
    if (phase < 0 || phase > 4) return;
    
    // Hide all
    document.querySelectorAll('.phase-section').forEach(s => s.classList.remove('active'));
    // Show target
    document.getElementById(`phase${phase}`).classList.add('active');
    
    // Update nav dots
    document.querySelectorAll('.phase-dot').forEach((dot, i) => {
        dot.classList.remove('active');
        if (i < phase) dot.classList.add('completed');
        if (i === phase) dot.classList.add('active');
    });
    
    state.currentPhase = phase;
    
    // Phase-specific init
    if (phase === 1 && state.p1ConversationStep === 0) initPhase1();
    if (phase === 2) initPhase2();
    if (phase === 3) initPhase3();
    if (phase === 4) initPhase4();
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---- Chat Helpers ----
function addMessage(containerId, type, content, options) {
    const container = document.getElementById(containerId);
    const avatar = type === 'ai' ? '🤖' : '👤';
    
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${type}-message fade-in`;
    
    let optionsHtml = '';
    if (options && options.length > 0) {
        optionsHtml = `<div class="message-options">${options.map((opt, i) => 
            `<button class="option-btn" data-option="${i}" onclick="handleOption(this, '${containerId}', ${i})">
                <span class="option-checkbox"></span>
                <span>${opt}</span>
            </button>`
        ).join('')}</div>`;
    }
    
    msgDiv.innerHTML = `
        <div class="message-avatar">${avatar}</div>
        <div class="message-content">
            ${content}
            ${optionsHtml}
        </div>
    `;
    
    container.appendChild(msgDiv);
    container.scrollTop = container.scrollHeight;
    return msgDiv;
}

function addTypingIndicator(containerId) {
    const container = document.getElementById(containerId);
    const div = document.createElement('div');
    div.className = 'message ai-message fade-in';
    div.id = 'typingIndicator';
    div.innerHTML = `
        <div class="message-avatar">🤖</div>
        <div class="message-content">
            <div class="typing-indicator">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            </div>
        </div>
    `;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}

function removeTypingIndicator() {
    const el = document.getElementById('typingIndicator');
    if (el) el.remove();
}

function simulateAIResponse(containerId, content, options, delay = 1200) {
    addTypingIndicator(containerId);
    return new Promise(resolve => {
        setTimeout(() => {
            removeTypingIndicator();
            const msg = addMessage(containerId, 'ai', content, options);
            resolve(msg);
        }, delay);
    });
}

// ---- PHASE 0: Idea Capture ----
const p0Responses = [
    {
        // After first user message
        aiReply: `<p>有意思！听起来你对这个方向很兴奋 🎯</p>
                  <p>让我再了解多一点——你脑海中这个系统最让你兴奋的点是什么？是 <strong>某个具体的交互画面</strong>，还是一种 <strong>玩家感受</strong>？</p>`,
    },
    {
        // After second user message
        aiReply: `<p>我理解了！这个点确实很有吸引力 ✨</p>
                  <p>最后想确认一下——你有没有玩过哪些游戏里的类似系统，觉得做得不错的，或者觉得"差一点就好了"的？</p>
                  <p class="message-hint">💡 说出参考可以帮我更准确地理解你想要的感觉</p>`,
    },
    {
        // After third user message — generate idea card
        aiReply: `<p>太棒了！我已经对你的想法有了比较清晰的理解 🎉</p>
                  <p>我帮你整理了一张 <strong>灵感卡片</strong>，看看是否准确地捕捉了你的想法？</p>`,
        showCard: true,
    },
];

function handleP0Send() {
    const input = document.getElementById('chatInput0');
    const text = input.value.trim();
    const hasFiles = state.pendingFiles.length > 0;
    
    if (!text && !hasFiles) return;
    
    // Build message content with images
    let msgContent = '';
    if (text) msgContent += `<p>${text}</p>`;
    if (hasFiles) {
        msgContent += buildMessageImagesHtml(state.pendingFiles);
    }
    
    addMessage('chatMessages0', 'user', msgContent);
    input.value = '';
    autoResizeTextarea(input);
    
    // Clear pending files
    clearPendingFiles();
    
    const step = state.p0ConversationStep;
    
    if (step < p0Responses.length) {
        const response = p0Responses[step];
        // If user uploaded images, acknowledge them
        let aiReply = response.aiReply;
        if (hasFiles) {
            aiReply = `<p>收到了你上传的参考图片，我会结合图片内容来理解你的想法 📸</p>` + aiReply;
        }
        simulateAIResponse('chatMessages0', aiReply).then(() => {
            if (response.showCard) {
                generateIdeaCard(text);
            }
        });
        state.p0ConversationStep++;
    } else {
        const ackText = hasFiles 
            ? `<p>收到图片了！这些参考很有帮助 📸 我已更新灵感卡片 ✏️</p>`
            : `<p>明白了，这些细节很有价值！我已经更新了灵感卡片 ✏️</p>`;
        simulateAIResponse('chatMessages0', ackText);
    }
}

function generateIdeaCard(lastInput) {
    setTimeout(() => {
        const card = document.getElementById('ideaCard0');
        document.getElementById('ideaSummary').textContent = 
            '基于情感羁绊的宠物养成系统，宠物会根据玩家行为发展出独特个性，形成专属的陪伴体验';
        
        const tagsContainer = document.getElementById('ideaTags');
        const tags = [
            { text: '宠物养成', cls: 'purple' },
            { text: '情感系统', cls: 'blue' },
            { text: '个性化AI', cls: 'cyan' },
            { text: '长线陪伴', cls: 'purple' },
        ];
        tagsContainer.innerHTML = tags.map(t => 
            `<span class="idea-tag ${t.cls}">${t.text}</span>`
        ).join('');
        
        document.getElementById('ideaRef').textContent = 
            '旅行青蛙（放置惊喜感）、Palia（温暖社交）、星露谷物语（养成深度）';
        document.getElementById('ideaExcitement').textContent = 
            '宠物能记住和玩家的互动历史，随时间发展出独特的行为模式和性格特征，每个玩家的宠物都是独一无二的';
        
        card.classList.remove('hidden');
    }, 800);
}

function restartChat() {
    document.getElementById('ideaCard0').classList.add('hidden');
}

// ---- PHASE 1: Concept Clarification ----
const p1ConversationFlow = [
    {
        dimension: 'experience',
        aiMessage: `<p>好的，现在让我们把灵感进一步明确 🎯</p>
                    <p>首先聊聊 <strong>玩家体验</strong>——玩家在使用这个宠物养成系统时，你最希望他们感受到什么？</p>`,
        options: [
            '🥰 温暖陪伴感 — 像真正养了一只宠物',
            '🏆 成就养成感 — 看着宠物一步步变强',
            '😲 惊喜发现感 — 不断发现宠物的新行为',
            '💕 情感羁绊感 — 和宠物建立深厚的情感连接',
        ],
        filledContent: '核心情感：温暖陪伴感 + 情感羁绊感。玩家期望获得类似"真正拥有一只懂我的宠物"的体验，关键在于宠物的反馈要有记忆性和独特性。',
    },
    {
        dimension: 'position',
        aiMessage: `<p>很好！"温暖陪伴"+"情感羁绊"是一个很棒的组合 ✨</p>
                    <p>接下来聊聊 <strong>系统定位</strong>——这个宠物养成系统在你们游戏里扮演什么角色？</p>`,
        options: [
            '⭐ 核心玩法 — 玩家主要就是在玩这个',
            '🔧 重要子系统 — 增强核心体验的重要组成',
            '🎁 锦上添花 — 有了更好，但非必须',
        ],
        filledContent: '定位为"重要子系统"，是增强核心游戏体验的重要组成部分。不是游戏的核心循环，但会贯穿整个游戏流程，与探索、战斗、社交等核心系统深度联动。',
    },
    {
        dimension: 'boundary',
        aiMessage: `<p>了解！作为重要子系统的定位很合理 👍</p>
                    <p>现在来明确 <strong>设计边界</strong>——有哪些是你觉得 <strong>这个系统绝对不能做</strong> 的事情？</p>`,
        options: [
            '🚫 不能付费买到最好的宠物（拒绝P2W）',
            '🚫 宠物不能永久死亡（保护玩家情感投入）',
            '🚫 不能有太重的日常任务负担',
            '🚫 不能让宠物成为纯战力数值工具',
        ],
        filledContent: '设计红线：①不能P2W，最好的宠物通过游玩获得；②宠物不能永久死亡；③不能变成日常打卡负担；④宠物不能沦为纯数值工具，个性比数值更重要。',
    },
    {
        dimension: 'success',
        aiMessage: `<p>非常清晰的设计边界！这会帮助开发团队减少很多歧义 ✅</p>
                    <p>最后一个维度—— <strong>成功标准</strong>。你觉得怎样算把这个系统做好了？</p>`,
        options: [
            '📊 玩家宠物互动频率 > 每日3次',
            '💬 社交平台上有玩家分享自己宠物的故事',
            '📈 使用宠物系统的玩家次日留存提高5%+',
            '❤️ 玩家调研中"宠物系统满意度"≥ 4.5/5',
        ],
        filledContent: '核心成功指标：①玩家日均互动≥3次；②社交平台出现UGC宠物故事分享；③宠物系统用户次日留存提升≥5%；④满意度评分≥4.5/5。',
    },
];

function initPhase1() {
    if (state.p1ConversationStep > 0) return;
    const flow = p1ConversationFlow[0];
    simulateAIResponse('chatMessages1', flow.aiMessage, flow.options, 800);
    state.p1ConversationStep = 1;
}

function handleOption(btn, containerId, optionIndex) {
    // Toggle selection
    btn.classList.toggle('selected');
}

function handleP1Send() {
    const input = document.getElementById('chatInput1');
    const text = input.value.trim();
    
    // Collect selected options
    const selectedOptions = document.querySelectorAll(`#chatMessages1 .option-btn.selected`);
    const lastOptions = document.querySelectorAll(`#chatMessages1 .message:last-child .option-btn`);
    
    // User might have selected options or typed text, or both
    let userText = '';
    if (selectedOptions.length > 0) {
        const selections = Array.from(selectedOptions).map(o => o.querySelector('span:last-child').textContent);
        userText = selections.join('、');
        // Disable the options after confirmation
        lastOptions.forEach(o => {
            o.style.pointerEvents = 'none';
            o.style.opacity = '0.6';
        });
    }
    if (text) {
        userText += (userText ? '\n' : '') + text;
    }
    
    if (!userText) return;
    
    addMessage('chatMessages1', 'user', `<p>${userText}</p>`);
    input.value = '';
    autoResizeTextarea(input);
    
    const step = state.p1ConversationStep - 1;
    
    if (step < p1ConversationFlow.length) {
        const currentFlow = p1ConversationFlow[step];
        
        // Update dimension card
        updateDimension(currentFlow.dimension, 'confirmed', currentFlow.filledContent);
        state.p1DimensionsDone++;
        updateP1Progress();
        
        // Next question
        if (step + 1 < p1ConversationFlow.length) {
            const nextFlow = p1ConversationFlow[step + 1];
            // Briefly show filling state on next dimension
            updateDimension(nextFlow.dimension, 'filling', null);
            
            simulateAIResponse('chatMessages1', nextFlow.aiMessage, nextFlow.options).then(() => {
                state.p1ConversationStep++;
            });
        } else {
            // All dimensions done
            simulateAIResponse('chatMessages1', 
                `<p>太棒了！所有 4 个核心维度都已确认 🎉</p>
                 <p>概念说明书已生成完毕，你可以在右侧查看完整内容。</p>
                 <p>准备好了就可以进入 <strong>功能拆解</strong> 阶段了！</p>`
            ).then(() => {
                state.p1ConversationStep++;
                const nextBtn = document.getElementById('p1NextBtn');
                nextBtn.classList.remove('disabled');
                nextBtn.textContent = '进入功能拆解 →';
            });
        }
    }
}

function updateDimension(dimKey, status, content) {
    const item = document.getElementById(`dim-${dimKey}`);
    const contentEl = document.getElementById(`dimContent-${dimKey}`);
    
    item.setAttribute('data-status', status);
    
    const statusBadge = item.querySelector('.dimension-status-badge');
    if (status === 'confirmed') {
        statusBadge.textContent = '已确认';
    } else if (status === 'filling') {
        statusBadge.textContent = '填充中...';
    }
    
    if (content) {
        contentEl.innerHTML = `<p class="dim-filled">${content}</p>`;
    }
}

function updateP1Progress() {
    const pct = Math.round((state.p1DimensionsDone / 4) * 100);
    document.getElementById('p1Progress').style.width = pct + '%';
    document.getElementById('p1ProgressText').textContent = pct + '%';
}

// ---- PHASE 2: Feature Decomposition ----
const featureData = {
    p0: [
        {
            icon: '🐾', name: '宠物获取', 
            desc: '通过野外探索、任务奖励、商店三种方式获取宠物，对应不同稀有度的宠物池。',
            complexity: '中', deps: ['背包系统', '商店系统'],
        },
        {
            icon: '🍖', name: '基础养成', 
            desc: '喂养、互动、玩耍等基础养成循环，影响宠物成长曲线和基础属性。',
            complexity: '中', deps: ['宠物获取'],
        },
        {
            icon: '🎨', name: '外观系统', 
            desc: '宠物外观随养成阶段变化，支持装饰品自定义。',
            complexity: '低', deps: ['基础养成'],
        },
    ],
    p1: [
        {
            icon: '💕', name: '情感羁绊', 
            desc: '基于互动历史的情感值系统，影响宠物对玩家的响应方式和专属对话。',
            complexity: '高', deps: ['基础养成'],
        },
        {
            icon: '🎭', name: '个性演化', 
            desc: '宠物根据玩家行为模式，逐步发展出独特的性格特征和行为偏好。',
            complexity: '极高', deps: ['情感羁绊'],
        },
    ],
    p2: [
        {
            icon: '📸', name: '宠物图鉴', 
            desc: '收集和展示已获取宠物的图鉴系统，含稀有度、发现记录。',
            complexity: '低', deps: ['宠物获取'],
        },
        {
            icon: '🤝', name: '宠物社交', 
            desc: '玩家间宠物互动、展示和比较功能。',
            complexity: '中', deps: ['情感羁绊'],
        },
    ],
};

function initPhase2() {
    const generating = document.getElementById('aiGenerating2');
    const columns = document.getElementById('featureColumns');
    const depSection = document.getElementById('dependencySection');
    const footer = document.getElementById('phase2Footer');
    
    // Reset view
    generating.classList.remove('hidden');
    columns.classList.add('hidden');
    depSection.classList.add('hidden');
    footer.classList.add('hidden');
    
    // Simulate AI generation
    setTimeout(() => {
        generating.classList.add('hidden');
        columns.classList.remove('hidden');
        
        renderFeatureColumn('p0Column', 'p0Count', featureData.p0);
        
        setTimeout(() => {
            renderFeatureColumn('p1Column', 'p1Count', featureData.p1);
            
            setTimeout(() => {
                renderFeatureColumn('p2Column', 'p2Count', featureData.p2);
                depSection.classList.remove('hidden');
                footer.classList.remove('hidden');
                renderDependencyGraph();
            }, 400);
        }, 400);
    }, 2000);
}

function renderFeatureColumn(columnId, countId, features) {
    const column = document.getElementById(columnId);
    const count = document.getElementById(countId);
    
    column.innerHTML = '';
    count.textContent = features.length;
    
    features.forEach((f, idx) => {
        const card = document.createElement('div');
        card.className = 'feature-card fade-in';
        card.style.animationDelay = `${idx * 0.1}s`;
        
        const complexityClass = 
            f.complexity === '低' ? 'fc-complexity-low' :
            f.complexity === '中' ? 'fc-complexity-mid' : 'fc-complexity-high';
        
        card.innerHTML = `
            <div class="feature-card-title">
                <span class="fc-icon">${f.icon}</span>
                <span class="fc-name">${f.name}</span>
            </div>
            <div class="feature-card-desc">${f.desc}</div>
            <div class="feature-card-meta">
                <span class="fc-meta-tag ${complexityClass}">复杂度: ${f.complexity}</span>
                ${f.deps.map(d => `<span class="fc-meta-tag">📎 ${d}</span>`).join('')}
            </div>
        `;
        
        column.appendChild(card);
    });
}

function renderDependencyGraph() {
    const graph = document.getElementById('dependencyGraph');
    graph.innerHTML = `
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:center;">
            <span class="dep-node">🛒 商店系统</span>
            <span class="dep-arrow">→</span>
            <span class="dep-node">🐾 宠物获取</span>
            <span class="dep-arrow">→</span>
            <span class="dep-node">🍖 基础养成</span>
            <span class="dep-arrow">→</span>
            <span class="dep-node">💕 情感羁绊</span>
            <span class="dep-arrow">→</span>
            <span class="dep-node">🎭 个性演化</span>
        </div>
    `;
}

// ---- PHASE 3: Requirement Specification ----
const specModules = [
    {
        icon: '🐾', name: '宠物获取', status: 'wip',
        sections: [
            {
                title: '功能概述', required: true, aiFilled: true,
                content: `<p>玩家可以通过三种方式获取宠物：</p>
                          <ul>
                            <li><strong>野外探索捕捉</strong> — 在不同区域的探索中随机遇到可捕捉的宠物</li>
                            <li><strong>任务奖励</strong> — 完成特定主线/支线任务后获得特殊宠物</li>
                            <li><strong>商店购买</strong> — 使用游戏内货币购买基础宠物</li>
                          </ul>
                          <p>每种方式对应不同稀有度的宠物池，野外探索可获得全稀有度宠物，任务奖励偏向稀有和史诗，商店仅提供普通和优秀品质。</p>`,
            },
            {
                title: '用户故事', required: true, aiFilled: true,
                content: `<ul>
                            <li>✅ 作为玩家，我想在野外探索时偶遇并捕捉宠物，以便获得惊喜和成就感</li>
                            <li>✅ 作为玩家，我想通过完成困难任务获得稀有宠物，以便展现我的实力和毅力</li>
                            <li>✅ 作为新手玩家，我想在商店快速获得第一只宠物，以便尽早体验养成玩法</li>
                          </ul>`,
            },
            {
                title: '核心流程', required: true, aiFilled: true, needsConfirm: true,
                content: `<p><strong>野外捕捉流程：</strong></p>
                          <p>进入探索区域 → 触发宠物遭遇（概率） → 显示宠物信息预览 → 玩家选择捕捉/离开 → 使用捕捉道具 → 判定成功/失败 → 成功则进入宠物栏</p>
                          <p><strong>任务奖励流程：</strong></p>
                          <p>接受含宠物奖励的任务 → 完成任务条件 → 领取奖励 → 宠物直接进入宠物栏</p>`,
                question: '捕捉过程是否需要小游戏交互（如瞄准/时机把握），还是纯概率判定？',
            },
            {
                title: '输入/输出', required: true, aiFilled: false, needsConfirm: true,
                content: `<p><strong>输入数据：</strong></p>
                          <ul>
                            <li>玩家等级、当前区域ID</li>
                            <li>背包空间 / 宠物栏空间</li>
                            <li>捕捉道具数量和等级</li>
                          </ul>
                          <p><strong>输出数据：</strong></p>
                          <ul>
                            <li>宠物实体（含初始属性、稀有度、外观ID）</li>
                            <li>捕捉日志记录</li>
                            <li>成就/图鉴进度更新</li>
                          </ul>`,
                question: '宠物是否占用背包格子？还是有独立的宠物栏？如果独立，宠物栏初始容量是多少？',
            },
            {
                title: '异常处理', required: true, aiFilled: true,
                content: `<ul>
                            <li>🔴 <strong>宠物栏已满</strong> → 提示"宠物栏已满"，引导前往管理界面释放/寄存</li>
                            <li>🔴 <strong>捕捉道具不足</strong> → 弹出道具不足提示，引导前往商店/制作</li>
                            <li>🔴 <strong>捕捉失败</strong> → 播放失败动画，宠物逃跑（道具消耗待确认）</li>
                            <li>🔴 <strong>断线重连</strong> → 捕捉过程中断线视为未发生，刷新遭遇</li>
                            <li>🟡 <strong>重复获取同一宠物</strong> → 允许持有多只，但图鉴不重复计数</li>
                          </ul>`,
            },
            {
                title: '验收标准', required: true, aiFilled: false, needsConfirm: true,
                content: `<ul>
                            <li>☑️ 三种获取方式均可正常获得宠物</li>
                            <li>☑️ 稀有度概率符合设计数值表（±2%误差）</li>
                            <li>☑️ 宠物获取后正确出现在宠物栏，数据持久化</li>
                            <li>☑️ 捕捉动画流畅（帧率≥30fps）</li>
                            <li>⬜ <em>[策划补充更多验收标准...]</em></li>
                          </ul>`,
                question: '是否需要新手引导捕捉教学关？如果是，需要单独列为验收标准。',
            },
        ],
    },
    {
        icon: '🍖', name: '基础养成', status: 'pending',
        sections: [
            {
                title: '功能概述', required: true, aiFilled: true,
                content: `<p>基础养成系统围绕"喂养-互动-成长"三大循环展开：</p>
                          <ul>
                            <li><strong>喂养</strong> — 使用食物道具恢复饥饿值，不同食物影响不同属性成长</li>
                            <li><strong>互动</strong> — 抚摸、玩耍等行为提升亲密度</li>
                            <li><strong>成长</strong> — 经验值积累触发等级提升和形态进化</li>
                          </ul>`,
            },
            {
                title: '用户故事', required: true, aiFilled: true,
                content: `<ul>
                            <li>✅ 作为玩家，我想喂养宠物并看到它的反应变化，以获得照顾它的成就感</li>
                            <li>✅ 作为玩家，我想看到宠物随时间成长和变化，以感受我们之间的陪伴历程</li>
                          </ul>`,
            },
        ],
    },
    {
        icon: '🎨', name: '外观系统', status: 'pending',
        sections: [
            {
                title: '功能概述', required: true, aiFilled: true,
                content: `<p>宠物外观随养成阶段变化，支持装饰品自定义，给予玩家个性化表达空间。</p>`,
            },
        ],
    },
];

function initPhase3() {
    renderModuleTabs();
    renderSpecEditor(0);
    updateP3Progress();
}

function renderModuleTabs() {
    const container = document.getElementById('moduleTabs');
    container.innerHTML = specModules.map((m, i) => {
        const statusText = m.status === 'wip' ? '编辑中' : m.status === 'done' ? '✓' : '待开始';
        const statusClass = m.status === 'wip' ? 'wip' : m.status === 'done' ? 'done' : '';
        return `<div class="module-tab ${i === state.activeModuleIndex ? 'active' : ''}" onclick="selectModule(${i})">
                    <span class="tab-icon">${m.icon}</span>
                    <span>${m.name}</span>
                    <span class="tab-status ${statusClass}">${statusText}</span>
                </div>`;
    }).join('');
}

function selectModule(index) {
    state.activeModuleIndex = index;
    renderModuleTabs();
    renderSpecEditor(index);
}

function renderSpecEditor(moduleIndex) {
    const module = specModules[moduleIndex];
    const titleContainer = document.getElementById('specModuleTitle');
    const sectionsContainer = document.getElementById('specSections');
    
    titleContainer.innerHTML = `
        <h3>${module.icon} ${module.name}</h3>
        <span class="ai-badge">AI 已预填 ${module.sections.filter(s => s.aiFilled).length}/${module.sections.length} 项</span>
    `;
    
    sectionsContainer.innerHTML = module.sections.map((s, i) => {
        const statusClass = s.aiFilled ? 'ai-filled' : 'needs-input';
        const sectionClass = s.needsConfirm ? 'needs-confirm' : '';
        const tagClass = s.required ? 'required' : 'optional';
        const tagText = s.required ? '必填' : '选填';
        
        let questionHtml = '';
        if (s.question) {
            questionHtml = `
                <div class="ai-question">${s.question}</div>
                <div class="confirm-actions">
                    <button class="btn-confirm accept" onclick="confirmSection(this)">✅ 确认内容</button>
                    <button class="btn-confirm edit" onclick="editSection(this)">✏️ 我来修改</button>
                </div>`;
        } else if (!s.aiFilled) {
            questionHtml = `
                <div class="confirm-actions">
                    <button class="btn-confirm accept" onclick="confirmSection(this)">✅ 确认内容</button>
                    <button class="btn-confirm edit" onclick="editSection(this)">✏️ 我来补充</button>
                </div>`;
        }
        
        return `<div class="spec-section ${sectionClass}">
                    <div class="spec-section-header">
                        <span class="ss-status ${statusClass}"></span>
                        <span class="ss-title">${s.title}</span>
                        <span class="ss-tag ${tagClass}">${tagText}</span>
                    </div>
                    <div class="spec-section-body">
                        ${s.content}
                        ${questionHtml}
                    </div>
                </div>`;
    }).join('');
}

function confirmSection(btn) {
    const section = btn.closest('.spec-section');
    section.classList.remove('needs-confirm');
    const status = section.querySelector('.ss-status');
    status.className = 'ss-status ai-filled';
    
    const actions = btn.closest('.confirm-actions');
    const question = section.querySelector('.ai-question');
    if (question) question.style.display = 'none';
    actions.innerHTML = '<span style="color:var(--accent-green);font-size:13px;">✅ 已确认</span>';
    
    updateP3Progress();
}

function editSection(btn) {
    const section = btn.closest('.spec-section');
    const body = section.querySelector('.spec-section-body');
    
    const actions = btn.closest('.confirm-actions');
    actions.innerHTML = `
        <textarea style="width:100%;background:var(--bg-input);border:1px solid var(--border-color-active);border-radius:var(--radius-sm);
            color:var(--text-primary);padding:10px;font-family:var(--font-primary);font-size:13px;min-height:60px;resize:vertical;outline:none;"
            placeholder="输入你的补充或修改..."></textarea>
        <div style="display:flex;gap:8px;margin-top:8px;">
            <button class="btn-confirm accept" onclick="saveEdit(this)">💾 保存</button>
        </div>
    `;
}

function saveEdit(btn) {
    const actions = btn.closest('.confirm-actions').parentElement;
    const textarea = actions.querySelector('textarea');
    if (textarea && textarea.value.trim()) {
        const p = document.createElement('p');
        p.style.color = 'var(--accent-blue-light)';
        p.style.marginTop = '8px';
        p.style.paddingTop = '8px';
        p.style.borderTop = '1px dashed var(--border-color)';
        p.innerHTML = `📝 策划补充：${textarea.value.trim()}`;
        actions.querySelector('.spec-section-body').appendChild(p);
    }
    confirmSection(btn);
}

function updateP3Progress() {
    const confirmed = document.querySelectorAll('#specSections .ss-status.ai-filled').length;
    const total = document.querySelectorAll('#specSections .ss-status').length;
    const pct = total > 0 ? Math.round((confirmed / total) * 100) : 0;
    document.getElementById('p3Progress').style.width = pct + '%';
    document.getElementById('p3ProgressText').textContent = pct + '%';
}

// ---- PHASE 4: Review Pre-check ----
const reviewCheckItems = [
    '检查必填维度完整性...',
    '检查模块间一致性...',
    '评估技术可行性...',
    '分析依赖关系...',
    '生成评审报告...',
];

function initPhase4() {
    const scanning = document.getElementById('reviewScanning');
    const report = document.getElementById('reviewReport');
    
    scanning.classList.remove('hidden');
    report.classList.add('hidden');
    
    // Render checklist
    const checklist = document.getElementById('scanChecklist');
    checklist.innerHTML = reviewCheckItems.map((item, i) => 
        `<div class="scan-item pending" id="scanItem${i}">
            <span class="scan-item-icon"></span>
            <span>${item}</span>
        </div>`
    ).join('');
    
    // Animate checklist
    reviewCheckItems.forEach((_, i) => {
        setTimeout(() => {
            const item = document.getElementById(`scanItem${i}`);
            item.classList.remove('pending');
            item.classList.add('checking');
            
            setTimeout(() => {
                item.classList.remove('checking');
                item.classList.add('done');
                
                if (i === reviewCheckItems.length - 1) {
                    setTimeout(() => showReport(), 600);
                }
            }, 800);
        }, i * 1000);
    });
}

function showReport() {
    document.getElementById('reviewScanning').classList.add('hidden');
    document.getElementById('reviewReport').classList.remove('hidden');
    
    // Set date
    document.getElementById('reportDate').textContent = 
        new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
    
    // Animate score rings
    setTimeout(() => {
        animateRing('completenessCircle', 92, 'completenessValue');
        animateRing('consistencyCircle', 100, 'consistencyValue');
        animateRing('feasibilityCircle', 78, 'feasibilityValue');
    }, 300);
    
    // Render report details
    renderReportDetails();
}

function animateRing(circleId, percent, valueId) {
    const circle = document.getElementById(circleId);
    const value = document.getElementById(valueId);
    const circumference = 2 * Math.PI * 42; // r=42
    const offset = circumference * (1 - percent / 100);
    
    circle.style.strokeDasharray = circumference;
    circle.style.strokeDashoffset = circumference;
    
    requestAnimationFrame(() => {
        circle.style.strokeDashoffset = offset;
    });
    
    // Animate number
    let current = 0;
    const step = percent / 30;
    const interval = setInterval(() => {
        current += step;
        if (current >= percent) {
            current = percent;
            clearInterval(interval);
        }
        value.textContent = Math.round(current) + '%';
    }, 40);
}

function renderReportDetails() {
    const container = document.getElementById('reportDetails');
    container.innerHTML = `
        <div class="report-section">
            <div class="report-section-header">
                <span class="rs-icon">✅</span>
                <h4>完整性检查</h4>
                <span class="rs-badge pass">92% 通过</span>
            </div>
            <div class="report-item">
                <span class="report-item-icon">✅</span>
                <span>6/6 必填维度已填写（功能概述、用户故事、核心流程、输入输出、异常处理、验收标准）</span>
            </div>
            <div class="report-item">
                <span class="report-item-icon">⚠️</span>
                <span><strong>"宠物获取 → 验收标准"</strong> 仅填写4条。建议补充：新手引导教学关验收标准、多端数据一致性验证。</span>
            </div>
        </div>
        
        <div class="report-section">
            <div class="report-section-header">
                <span class="rs-icon">✅</span>
                <h4>一致性检查</h4>
                <span class="rs-badge pass">100% 通过</span>
            </div>
            <div class="report-item">
                <span class="report-item-icon">✅</span>
                <span>术语使用统一，全文档无矛盾描述</span>
            </div>
            <div class="report-item">
                <span class="report-item-icon">✅</span>
                <span>模块间接口定义一致，数据流向无冲突</span>
            </div>
        </div>
        
        <div class="report-section">
            <div class="report-section-header">
                <span class="rs-icon">⚠️</span>
                <h4>可行性预警</h4>
                <span class="rs-badge warn">2 项预警</span>
            </div>
            <div class="report-item">
                <span class="report-item-icon">🟡</span>
                <span><strong>"个性演化"模块</strong> 复杂度标记为"极高"。建议拆分为两个迭代：V1 先做基于规则的简单个性系统，V2 再引入 AI 驱动的深度个性化。</span>
            </div>
            <div class="report-item">
                <span class="report-item-icon">🟡</span>
                <span><strong>"情感羁绊"</strong> 依赖的行为记忆系统需要提前与后端讨论数据存储方案，预计会增加存储成本。</span>
            </div>
        </div>
        
        <div class="report-section">
            <div class="report-section-header">
                <span class="rs-icon">🔗</span>
                <h4>依赖关系</h4>
                <span class="rs-badge pass">检查完成</span>
            </div>
            <div class="report-item">
                <span class="report-item-icon">✅</span>
                <span><strong>背包系统</strong> — 已就绪，接口可用</span>
            </div>
            <div class="report-item">
                <span class="report-item-icon">🟡</span>
                <span><strong>商店系统</strong> — 开发中，预计下周完成。建议与商店团队确认宠物商品的接入时间。</span>
            </div>
        </div>
        
        <div class="report-section">
            <div class="report-section-header">
                <span class="rs-icon">💬</span>
                <h4>评审讨论建议</h4>
            </div>
            <div class="report-item">
                <span class="report-item-icon">1️⃣</span>
                <span>宠物是否占用背包格子？（需求文档中有两处提到但未最终确定）</span>
            </div>
            <div class="report-item">
                <span class="report-item-icon">2️⃣</span>
                <span>捕捉失败是否消耗道具？这会直接影响经济系统平衡。</span>
            </div>
            <div class="report-item">
                <span class="report-item-icon">3️⃣</span>
                <span>AI 驱动的个性演化系统的技术可行性，建议邀请 AI 组同学参与评审。</span>
            </div>
        </div>
    `;
}

// ---- Event Listeners & Init ----
function autoResizeTextarea(textarea) {
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
}

function initEventListeners() {
    // Chat inputs — auto resize
    document.querySelectorAll('.chat-input').forEach(input => {
        input.addEventListener('input', () => autoResizeTextarea(input));
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                const phase = input.id.replace('chatInput', '');
                if (phase === '0') handleP0Send();
                else if (phase === '1') handleP1Send();
            }
        });
    });
    
    // Send buttons
    document.querySelectorAll('.chat-send-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const phase = btn.getAttribute('data-phase');
            if (phase === '0') handleP0Send();
            else if (phase === '1') handleP1Send();
        });
    });
    
    // Regenerate button
    document.getElementById('regenerateBtn').addEventListener('click', () => {
        initPhase2();
    });
    
    // ---- File Upload ----
    initFileUpload();
}

// ---- File Upload System ----
function initFileUpload() {
    const fileInput = document.getElementById('fileInput0');
    const chatInputArea = fileInput?.closest('.chat-input-area');
    
    if (!fileInput || !chatInputArea) return;
    
    // File input change
    fileInput.addEventListener('change', (e) => {
        handleFiles(Array.from(e.target.files));
        fileInput.value = ''; // Reset so same file can be re-selected
    });
    
    // Drag and drop
    chatInputArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        chatInputArea.classList.add('drag-over');
    });
    
    chatInputArea.addEventListener('dragleave', (e) => {
        e.preventDefault();
        e.stopPropagation();
        // Only remove if leaving the container itself
        if (!chatInputArea.contains(e.relatedTarget)) {
            chatInputArea.classList.remove('drag-over');
        }
    });
    
    chatInputArea.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        chatInputArea.classList.remove('drag-over');
        const files = Array.from(e.dataTransfer.files);
        if (files.length > 0) {
            handleFiles(files);
        }
    });
    
    // Clipboard paste (images)
    const chatInput = document.getElementById('chatInput0');
    chatInput.addEventListener('paste', (e) => {
        const items = Array.from(e.clipboardData.items);
        const imageItems = items.filter(item => item.type.startsWith('image/'));
        if (imageItems.length > 0) {
            e.preventDefault();
            const files = imageItems.map(item => item.getAsFile()).filter(Boolean);
            handleFiles(files);
        }
    });
}

function handleFiles(files) {
    files.forEach(file => {
        // Validate file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
            alert(`文件 "${file.name}" 超过 10MB 限制`);
            return;
        }
        
        const isImage = file.type.startsWith('image/');
        const reader = new FileReader();
        
        reader.onload = (e) => {
            const fileData = {
                id: Date.now() + '_' + Math.random().toString(36).substr(2, 6),
                name: file.name,
                type: file.type,
                size: file.size,
                isImage: isImage,
                dataUrl: isImage ? e.target.result : null,
            };
            
            state.pendingFiles.push(fileData);
            renderPreviewStrip();
        };
        
        if (isImage) {
            reader.readAsDataURL(file);
        } else {
            reader.readAsArrayBuffer(file);
            // For non-image files, trigger onload immediately with no dataUrl
            const fileData = {
                id: Date.now() + '_' + Math.random().toString(36).substr(2, 6),
                name: file.name,
                type: file.type,
                size: file.size,
                isImage: false,
                dataUrl: null,
            };
            state.pendingFiles.push(fileData);
            renderPreviewStrip();
            reader.abort();
        }
    });
}

function renderPreviewStrip() {
    const strip = document.getElementById('uploadPreviewStrip0');
    const container = document.getElementById('previewItems0');
    
    if (state.pendingFiles.length === 0) {
        strip.classList.add('hidden');
        container.innerHTML = '';
        return;
    }
    
    strip.classList.remove('hidden');
    
    container.innerHTML = state.pendingFiles.map(f => {
        if (f.isImage && f.dataUrl) {
            return `<div class="preview-item" data-file-id="${f.id}">
                        <img src="${f.dataUrl}" alt="${f.name}">
                        <button class="preview-remove-btn" onclick="removePendingFile('${f.id}')">✕</button>
                    </div>`;
        } else {
            const icon = getFileIcon(f.type, f.name);
            return `<div class="preview-item" data-file-id="${f.id}">
                        <div class="preview-item-file">
                            <span class="file-icon">${icon}</span>
                            <span class="file-name">${f.name}</span>
                        </div>
                        <button class="preview-remove-btn" onclick="removePendingFile('${f.id}')">✕</button>
                    </div>`;
        }
    }).join('');
}

function removePendingFile(fileId) {
    state.pendingFiles = state.pendingFiles.filter(f => f.id !== fileId);
    renderPreviewStrip();
}

function clearPendingFiles() {
    state.pendingFiles = [];
    renderPreviewStrip();
}

function getFileIcon(mimeType, name) {
    if (mimeType?.includes('pdf')) return '📄';
    if (mimeType?.includes('word') || name?.endsWith('.doc') || name?.endsWith('.docx')) return '📝';
    if (mimeType?.includes('sheet') || name?.endsWith('.xls') || name?.endsWith('.xlsx')) return '📊';
    if (mimeType?.includes('video')) return '🎬';
    return '📎';
}

function buildMessageImagesHtml(files) {
    const images = files.filter(f => f.isImage && f.dataUrl);
    const nonImages = files.filter(f => !f.isImage);
    
    let html = '';
    
    if (images.length > 0) {
        html += `<div class="message-images">`;
        images.forEach(img => {
            html += `<div class="message-image-thumb" onclick="openLightbox('${img.dataUrl}')">
                        <img src="${img.dataUrl}" alt="${img.name}">
                     </div>`;
        });
        html += `</div>`;
    }
    
    if (nonImages.length > 0) {
        html += `<p style="margin-top:8px;color:var(--text-secondary);font-size:13px;">`;
        nonImages.forEach(f => {
            html += `${getFileIcon(f.type, f.name)} ${f.name}　`;
        });
        html += `</p>`;
    }
    
    return html;
}

function openLightbox(src) {
    const lb = document.createElement('div');
    lb.className = 'image-lightbox';
    lb.onclick = () => lb.remove();
    lb.innerHTML = `
        <button class="image-lightbox-close" onclick="event.stopPropagation(); this.parentElement.remove();">✕</button>
        <img src="${src}" onclick="event.stopPropagation();">
    `;
    document.body.appendChild(lb);
    
    // Close on Escape
    const onEsc = (e) => {
        if (e.key === 'Escape') {
            lb.remove();
            document.removeEventListener('keydown', onEsc);
        }
    };
    document.addEventListener('keydown', onEsc);
}

// ---- Bootstrap ----
document.addEventListener('DOMContentLoaded', () => {
    initPhaseIndicator();
    initEventListeners();
});
