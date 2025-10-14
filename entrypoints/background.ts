import {_service} from "@/entrypoints/service/_service";
import {config} from "@/entrypoints/utils/config";
import {CONTEXT_MENU_IDS} from "@/entrypoints/utils/constant";

// 翻译状态管理
let translationStateMap = new Map<number, boolean>(); // tabId -> isTranslated



export default defineBackground({
    persistent: {
        safari: false,
    },
    main() {
        // 创建右键菜单项
        try {
            // 创建父菜单
            browser.contextMenus.create({
                id: 'fluentread-parent',
                title: 'FluentRead',
                contexts: ['page', 'selection'],
            });
            
            // 创建全文翻译子菜单
            browser.contextMenus.create({
                id: CONTEXT_MENU_IDS.TRANSLATE_FULL_PAGE,
                title: '全文翻译',
                parentId: 'fluentread-parent',
                contexts: ['page', 'selection'],
            });
            
            // 创建撤销翻译子菜单
            browser.contextMenus.create({
                id: CONTEXT_MENU_IDS.RESTORE_ORIGINAL,
                title: '撤销翻译',
                parentId: 'fluentread-parent',
                contexts: ['page', 'selection'],
                enabled: false, // 初始状态为禁用
            });
        } catch (error) {
            console.error('Error setting up context menu:', error);
        }

        // 监听右键菜单点击事件
        browser.contextMenus.onClicked.addListener((info: any, tab: any) => {
            if (!tab?.id) return;
            
            if (info.menuItemId === CONTEXT_MENU_IDS.TRANSLATE_FULL_PAGE) {
                // 发送消息到内容脚本触发全文翻译
                browser.tabs.sendMessage(tab.id, {
                    type: 'contextMenuTranslate',
                    action: 'fullPage'
                }).then(() => {
                    // 更新翻译状态
                    translationStateMap.set(tab.id!, true);
                    updateContextMenus(tab.id!);
                }).catch((error: any) => {
                    console.error('Failed to send message to content script:', error);
                });
            } else if (info.menuItemId === CONTEXT_MENU_IDS.RESTORE_ORIGINAL) {
                // 发送消息到内容脚本撤销翻译
                browser.tabs.sendMessage(tab.id, {
                    type: 'contextMenuTranslate',
                    action: 'restore'
                }).then(() => {
                    // 更新翻译状态
                    translationStateMap.set(tab.id!, false);
                    updateContextMenus(tab.id!);
                }).catch((error: any) => {
                    console.error('Failed to send message to content script:', error);
                });
            }
        });

        // 更新右键菜单状态
        const updateContextMenus = (tabId: number) => {
            const isTranslated = translationStateMap.get(tabId) || false;
            
            try {
                // 更新全文翻译菜单项
                browser.contextMenus.update(CONTEXT_MENU_IDS.TRANSLATE_FULL_PAGE, {
                    enabled: !isTranslated,
                    title: isTranslated ? '全文翻译 (已翻译)' : '全文翻译'
                });
                
                // 更新撤销翻译菜单项
                browser.contextMenus.update(CONTEXT_MENU_IDS.RESTORE_ORIGINAL, {
                    enabled: isTranslated,
                    title: isTranslated ? '撤销翻译' : '撤销翻译 (无翻译)'
                });
            } catch (error) {
                console.error('Failed to update context menus:', error);
            }
        };

        // 监听标签页切换事件，更新菜单状态
        browser.tabs.onActivated.addListener((activeInfo: any) => {
            updateContextMenus(activeInfo.tabId);
        });

        // 监听标签页更新事件（页面刷新等）
        browser.tabs.onUpdated.addListener((tabId: any, changeInfo: any) => {
            if (changeInfo.status === 'complete') {
                // 页面加载完成，重置翻译状态
                translationStateMap.set(tabId, false);
                updateContextMenus(tabId);
            }
        });

        // 监听标签页关闭事件，清理状态
        browser.tabs.onRemoved.addListener((tabId: any) => {
            translationStateMap.delete(tabId);
        });

        // 处理翻译请求
        browser.runtime.onMessage.addListener((message: any) => {
            return new Promise(async (resolve, reject) => {
                try {
                    const serviceToUse = message.service || config.service;

                    if (!serviceToUse || !_service[serviceToUse]) {
                        console.error('[Background] 无效的翻译服务:', serviceToUse);
                        reject(new Error(`无效的翻译服务: ${serviceToUse}`));
                        return;
                    }

                    if (!message.origin) {
                        console.error('[Background] 翻译消息缺少 origin 参数');
                        reject(new Error('翻译消息缺少必要参数'));
                        return;
                    }

                    // 动态组装服务配置
                    const serviceConfig = {
                        ...message, // 原始消息内容
                        from: config.from,
                        to: config.to,
                        // 根据 serviceToUse 获取特定配置
                        token: config.token[serviceToUse],
                        model: config.model[serviceToUse],
                        customModel: config.customModel[serviceToUse],
                        robot_id: config.robot_id[serviceToUse],
                        proxy: config.proxy[serviceToUse],
                        system_role: config.system_role[serviceToUse],
                        user_role: config.user_role[serviceToUse],
                        // 全局配置
                        ak: config.ak,
                        sk: config.sk,
                        youdaoAppKey: config.youdaoAppKey,
                        youdaoAppSecret: config.youdaoAppSecret,
                        tencentSecretId: config.tencentSecretId,
                        tencentSecretKey: config.tencentSecretKey,
                        custom: config.custom,
                        deeplx: config.deeplx,
                        newApiUrl: config.newApiUrl,
                        azureOpenaiEndpoint: config.azureOpenaiEndpoint,
                    };

                    // 调用服务
                    _service[serviceToUse](serviceConfig)
                        .then(resp => resolve(resp))
                        .catch(error => reject(error));
                } catch (error) {
                    console.error('[Background] 翻译请求处理失败:', error);
                    reject(error);
                }
            });
        });
    }
});
