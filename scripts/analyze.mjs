// Build kèm báo cáo dung lượng: mở dist/stats.html để xem thư viện nào chiếm chỗ.
// Chạy: npm run analyze
process.env.ANALYZE = "1";
const { build } = await import("vite");
await build();
console.log("\nĐã tạo dist/stats.html (mở bằng trình duyệt).");
