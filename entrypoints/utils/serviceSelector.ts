/**
 * 服务选择工具模块
 * 根据场景和配置，返回应该使用的翻译服务
 */

import { config } from './config';

/**
 * 验证服务标识是否有效
 * @param service 服务标识
 * @returns 是否有效
 */
function isValidService(service: string | undefined | null): boolean {
    return !!service && service.trim().length > 0;
}

/**
 * 获取鼠标悬浮翻译使用的服务
 * @returns 翻译服务标识
 */
export function getHoverService(): string {
    // 如果启用了专用服务且配置了有效的服务，使用专用服务；否则使用默认服务
    if (config.enableCustomHoverService && isValidService(config.customHoverService)) {
        return config.customHoverService;
    }
    return config.service || 'microsoft'; // 如果默认服务也无效，回退到微软翻译
}

/**
 * 获取全文翻译使用的服务
 * @returns 翻译服务标识
 */
export function getFullPageService(): string {
    // 如果启用了专用服务且配置了有效的服务，使用专用服务；否则使用默认服务
    if (config.enableCustomFullPageService && isValidService(config.customFullPageService)) {
        return config.customFullPageService;
    }
    return config.service || 'microsoft'; // 如果默认服务也无效，回退到微软翻译
}

/**
 * 获取输入框翻译使用的服务
 * @returns 翻译服务标识
 */
export function getInputBoxService(): string {
    // 如果启用了专用服务且配置了有效的服务，使用专用服务；否则使用默认服务
    if (config.enableCustomInputBoxService && isValidService(config.customInputBoxService)) {
        return config.customInputBoxService;
    }
    return config.service || 'microsoft'; // 如果默认服务也无效，回退到微软翻译
}
