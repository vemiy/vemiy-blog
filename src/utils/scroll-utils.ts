import { BANNER_HEIGHT } from "@/constants/constants";

const backToTopBtn = document.getElementById("back-to-top-btn");

/** 控制返回顶部按钮的显隐 */
export function scrollFunction(): void {
	if (document.documentElement.classList.contains("is-page-transitioning")) {
		return;
	}
	if (!backToTopBtn) return;

	const scrollTop = document.documentElement.scrollTop;
	const threshold = window.innerHeight * (BANNER_HEIGHT / 100);
	requestAnimationFrame(() => {
		if (scrollTop > threshold) {
			backToTopBtn.classList.remove("hide");
		} else {
			backToTopBtn.classList.add("hide");
		}
	});
}

let scrollTimeout: number;

/** 注册滚动监听并初始化按钮显隐状态 */
export function initScroll(): void {
	window.addEventListener(
		"scroll",
		() => {
			if (scrollTimeout) {
				cancelAnimationFrame(scrollTimeout);
			}
			scrollTimeout = requestAnimationFrame(scrollFunction);
		},
		{ passive: true },
	);

	scrollFunction();
}
