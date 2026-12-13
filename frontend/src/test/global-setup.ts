/** Run every test in Indian Standard Time so date formatting assertions are the same on any machine. */
export default function setup() {
  process.env.TZ = 'Asia/Kolkata';
}
