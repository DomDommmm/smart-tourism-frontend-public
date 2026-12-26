/**
 * Static support knowledge base for SmartPlace chatbot.
 * Each entry contains bilingual (VI/EN) question variants and answers.
 * Used by the frontend-only RAG search to match user questions.
 */

const supportKnowledge = [
  // ─── Tài khoản & Đăng nhập ───
  {
    id: 'account-register',
    category: 'account',
    keywords: ['đăng ký', 'tạo tài khoản', 'register', 'sign up', 'signup', 'tài khoản mới', 'new account'],
    question: 'Làm sao để đăng ký tài khoản SmartPlace?',
    questionVariants: [
      'How to register a SmartPlace account?',
      'How do I create an account?',
      'Tôi muốn tạo tài khoản mới',
      'Cách đăng ký',
      'Sign up for SmartPlace',
      'Tạo tài khoản như thế nào'
    ],
    answer: 'Để đăng ký tài khoản SmartPlace, bạn cần cung cấp họ tên đầy đủ, địa chỉ email và mật khẩu. Sau khi đăng ký hoặc đăng nhập thành công, bạn sẽ được chuyển đến trang Dashboard.\n\nTo register, provide your full name, email address, and password. After registration or sign-in, SmartPlace redirects you to the dashboard.'
  },
  {
    id: 'account-login',
    category: 'account',
    keywords: ['đăng nhập', 'login', 'sign in', 'signin', 'không vào được', 'cannot login', 'lỗi đăng nhập'],
    question: 'Tôi không đăng nhập được, phải làm sao?',
    questionVariants: [
      'I cannot sign in',
      'Login failed',
      'Không đăng nhập được',
      'Lỗi đăng nhập',
      'How to login',
      'Cách đăng nhập',
      'Sign in problem',
      'Tại sao tôi không vào được tài khoản'
    ],
    answer: 'Nếu bạn không đăng nhập được, hãy thử:\n1. Kiểm tra lại địa chỉ email đã nhập đúng chưa\n2. Đặt lại mật khẩu nếu có tùy chọn đó\n3. Nếu vẫn không được, liên hệ bộ phận hỗ trợ SmartPlace kèm ảnh chụp màn hình lỗi\n\nIf sign-in repeatedly fails, verify your email address, reset your password when that option is available, and contact SmartPlace support with a screenshot of the error.'
  },
  {
    id: 'account-password',
    category: 'account',
    keywords: ['mật khẩu', 'password', 'đổi mật khẩu', 'change password', 'reset password', 'quên mật khẩu', 'forgot password'],
    question: 'Làm sao đổi mật khẩu?',
    questionVariants: [
      'How to change password?',
      'I forgot my password',
      'Tôi quên mật khẩu',
      'Đổi mật khẩu ở đâu',
      'Reset password',
      'Cách thay đổi mật khẩu'
    ],
    answer: 'Bạn có thể đổi mật khẩu trong phần Cài đặt (Settings). Bạn cần nhập mật khẩu hiện tại và mật khẩu mới hợp lệ.\n\nPassword changes are available in Settings and require the current password plus a valid new password.\n\n⚠️ Không bao giờ chia sẻ mật khẩu hoặc mã xác minh trong chat hỗ trợ.'
  },
  {
    id: 'account-profile',
    category: 'account',
    keywords: ['hồ sơ', 'profile', 'tên', 'name', 'số điện thoại', 'phone', 'ảnh đại diện', 'avatar', 'cập nhật thông tin', 'update profile'],
    question: 'Làm sao cập nhật thông tin cá nhân?',
    questionVariants: [
      'How to update my profile?',
      'Change my name',
      'Đổi tên hiển thị',
      'Cập nhật số điện thoại',
      'Thay ảnh đại diện',
      'Update phone number',
      'Change profile picture'
    ],
    answer: 'Bạn có thể cập nhật tên, số điện thoại và ảnh đại diện trong phần Cài đặt (Settings).\n\nProfile name, phone number, and profile picture can be updated in Settings.'
  },
  {
    id: 'account-session',
    category: 'account',
    keywords: ['phiên', 'session', 'hết hạn', 'expired', 'bị đăng xuất', 'logged out', 'tự động đăng xuất'],
    question: 'Tại sao tôi bị đăng xuất?',
    questionVariants: [
      'Why was I logged out?',
      'Session expired',
      'Phiên hết hạn',
      'Tự động đăng xuất',
      'Bị đăng xuất tự động'
    ],
    answer: 'Nếu phiên đăng nhập hết hạn, bạn chỉ cần đăng nhập lại. Đây là cơ chế bảo mật bình thường.\n\nIf a session expires, simply sign in again. This is a normal security mechanism.'
  },

  // ─── Gợi ý địa điểm & Tìm kiếm ───
  {
    id: 'recommend-nearby',
    category: 'recommendation',
    keywords: ['gợi ý', 'recommendation', 'nearby', 'gần đây', 'địa điểm', 'place', 'tìm kiếm', 'search', 'quanh đây', 'xung quanh'],
    question: 'Gợi ý địa điểm hoạt động như thế nào?',
    questionVariants: [
      'How do recommendations work?',
      'How does nearby search work?',
      'Tìm kiếm gần đây hoạt động ra sao',
      'Gợi ý địa điểm là gì',
      'Cách tìm địa điểm',
      'Find nearby places'
    ],
    answer: 'Dashboard sử dụng vị trí thiết bị của bạn để tìm các địa điểm gần đây. Kết quả được xếp hạng dựa trên: khoảng cách, đánh giá, sở thích cá nhân, ý định tìm kiếm, thời tiết, giờ hoạt động, và địa điểm trong nhà hay ngoài trời.\n\nPhạm vi tìm kiếm mặc định khoảng 10 km.\n\nThe dashboard uses your device location to find nearby places, ranked by distance, rating, preferences, search intent, weather, operating hours, and indoor/outdoor status. The default search range is about 10 km.'
  },
  {
    id: 'recommend-empty',
    category: 'recommendation',
    keywords: ['không có kết quả', 'no results', 'trống', 'empty', 'không tìm thấy', 'not found', 'không hiện', 'không hiển thị', 'danh sách trống'],
    question: 'Không thấy địa điểm nào, phải làm sao?',
    questionVariants: [
      'No places found',
      'No recommendations showing',
      'Danh sách trống',
      'Không tìm thấy địa điểm',
      'Không có gợi ý nào',
      'Why are there no results?',
      'Tại sao không hiện địa điểm'
    ],
    answer: 'Nếu không thấy địa điểm nào, hãy thử:\n1. Nhấn nút Refresh GPS\n2. Cho phép quyền truy cập vị trí trong trình duyệt/thiết bị\n3. Xóa các bộ lọc loại địa điểm và thuộc tính đang chọn\n4. Thử cụm từ tìm kiếm ngắn và rộng hơn\n5. Tải lại trang sau khi thay đổi quyền vị trí\n\nNếu vẫn không có kết quả, gửi cho bộ phận hỗ trợ: ảnh chụp màn hình, thời gian, vị trí hiển thị, và bộ lọc đã dùng.\n\nIf no places appear: use Refresh GPS, allow location access, clear filters, try a broader phrase, and refresh the page.'
  },
  {
    id: 'recommend-filters',
    category: 'recommendation',
    keywords: ['bộ lọc', 'filter', 'loại địa điểm', 'place type', 'thuộc tính', 'attribute', 'nhà hàng', 'restaurant', 'cafe', 'quán cà phê', 'bãi biển', 'beach', 'công viên', 'park'],
    question: 'Có những bộ lọc nào?',
    questionVariants: [
      'What filters are available?',
      'Place types',
      'Các loại địa điểm',
      'Bộ lọc có gì',
      'Filter options',
      'Loại hình nào có'
    ],
    answer: '📍 Loại địa điểm: nhà hàng, quán cà phê, bar, công viên, bãi biển, núi, địa danh, bảo tàng, mua sắm, giải trí, chỗ ở.\n\n🏷️ Thuộc tính: không gian làm việc, chỗ ngồi ngoài trời, lãng mạn, thân thiện trẻ em, thân thiện thú cưng, nhạc sống, tham quan, phiêu lưu, chăm sóc sức khỏe, workshop.\n\nPlace types: restaurant, cafe, bar, park, beach, mountain, landmark, museum, shopping, entertainment, accommodation.\nAttributes: workspace, outdoor seating, romantic, kid friendly, pet friendly, live music, sightseeing, adventure, wellness, workshop.'
  },

  // ─── Tìm kiếm tự nhiên ───
  {
    id: 'search-natural',
    category: 'search',
    keywords: ['tìm kiếm tự nhiên', 'natural language', 'smart search', 'tìm kiếm thông minh', 'hỏi bằng câu', 'AI search', 'tìm bằng câu hỏi'],
    question: 'Tìm kiếm bằng ngôn ngữ tự nhiên là gì?',
    questionVariants: [
      'What is natural language search?',
      'How does smart search work?',
      'Tìm kiếm thông minh hoạt động thế nào',
      'Tìm kiếm bằng câu hỏi',
      'AI search feature',
      'Cách dùng smart search'
    ],
    answer: 'Dashboard có thể hiểu yêu cầu bằng ngôn ngữ tự nhiên và chuyển thành sở thích và bộ lọc địa điểm. Ví dụ: "quán cà phê yên tĩnh có Wi-Fi mạnh" hoặc "địa điểm tham quan ngoài trời".\n\nNếu tìm kiếm thông minh tạm thời không khả dụng, bạn vẫn có thể làm mới gợi ý gần đây và chọn bộ lọc thủ công. Hãy thử cụm từ ngắn hơn nếu kết quả quá ít.\n\nThe dashboard can interpret natural-language requests like "quiet cafe with strong Wi-Fi". Try a shorter, broader phrase if a specific request returns no results.'
  },

  // ─── Chi tiết địa điểm & Đánh giá ───
  {
    id: 'place-detail',
    category: 'place',
    keywords: ['chi tiết', 'detail', 'thông tin địa điểm', 'place info', 'địa chỉ', 'address', 'giờ mở cửa', 'hours', 'bản đồ', 'map'],
    question: 'Trang chi tiết địa điểm có gì?',
    questionVariants: [
      'What is on the place detail page?',
      'Place information',
      'Xem thông tin địa điểm',
      'Chi tiết địa điểm gồm gì',
      'Place details'
    ],
    answer: 'Khi chọn một gợi ý, trang chi tiết hiển thị: địa chỉ, bản đồ, giờ hoạt động, môi trường, điểm đánh giá các khía cạnh, và các đánh giá từ người dùng khác.\n\nSelecting a recommendation opens its place detail page with address, map, operating hours, environment, aspect scores, and review snippets.'
  },
  {
    id: 'place-review',
    category: 'place',
    keywords: ['đánh giá', 'review', 'rating', 'xếp hạng', 'viết đánh giá', 'write review', 'cho điểm', 'rate'],
    question: 'Làm sao để đánh giá địa điểm?',
    questionVariants: [
      'How to write a review?',
      'How to rate a place?',
      'Viết đánh giá như thế nào',
      'Cho điểm địa điểm',
      'Cách đánh giá',
      'Submit a review'
    ],
    answer: 'Người dùng đã đăng nhập có thể đánh giá từ 1 đến 5 sao và viết nhận xét cho địa điểm. Hệ thống gợi ý sẽ bắt đầu điều chỉnh theo sở thích của bạn sau khi bạn thích ít nhất 5 địa điểm (đánh giá 4-5 sao).\n\nSigned-in users can rate from 1 to 5 and write a review. The recommendation system adapts after at least five liked places (rating 4 or 5).'
  },
  {
    id: 'place-preferences',
    category: 'place',
    keywords: ['sở thích', 'preference', 'cá nhân hóa', 'personalize', 'gợi ý cá nhân', 'personal recommendation'],
    question: 'Gợi ý cá nhân hóa hoạt động thế nào?',
    questionVariants: [
      'How do personalized recommendations work?',
      'Sở thích cá nhân',
      'Cá nhân hóa gợi ý',
      'Khi nào gợi ý phù hợp với tôi',
      'How to improve recommendations'
    ],
    answer: 'Hệ thống gợi ý bắt đầu điều chỉnh theo sở thích của bạn sau khi bạn đánh giá ít nhất 5 địa điểm với 4-5 sao. Trước đó, sở thích sẽ ở trạng thái trung lập.\n\nĐể cải thiện gợi ý, hãy đánh giá nhiều địa điểm khác nhau một cách trung thực.\n\nThe system adapts after at least five liked places (rated 4-5). Rate several different places honestly to improve recommendations.'
  },

  // ─── GPS & Vị trí ───
  {
    id: 'gps-location',
    category: 'gps',
    keywords: ['gps', 'vị trí', 'location', 'định vị', 'tọa độ', 'coordinates', 'refresh gps', 'quyền vị trí', 'location permission'],
    question: 'GPS không hoạt động, phải làm sao?',
    questionVariants: [
      'GPS is not working',
      'Location not found',
      'Không định vị được',
      'Vị trí không chính xác',
      'GPS lỗi',
      'Fix GPS issue',
      'Cách bật vị trí'
    ],
    answer: 'Nếu GPS không hoạt động, hãy thử:\n1. Kiểm tra quyền truy cập vị trí trong trình duyệt hoặc thiết bị\n2. Bật dịch vụ vị trí (Location Services) trên thiết bị\n3. Di chuyển đến khu vực có tín hiệu tốt hơn\n4. Nhấn nút Refresh GPS\n5. Tải lại trang sau khi thay đổi quyền\n\nSmartPlace có thể tạm thời hiển thị tọa độ khi không thể giải quyết địa chỉ. Hãy xác nhận vị trí thực trước khi dùng tính năng an toàn.\n\nIf GPS is unavailable: check location permission, enable device location services, move to a clearer signal area, and use Refresh GPS.'
  },
  {
    id: 'gps-heartbeat',
    category: 'gps',
    keywords: ['heartbeat', 'nhịp tim', 'safety monitor', 'theo dõi vị trí', 'location history', 'lịch sử vị trí', 'giám sát an toàn'],
    question: 'Safety Monitor và heartbeat là gì?',
    questionVariants: [
      'What is Safety Monitor?',
      'Location heartbeat',
      'Giám sát an toàn hoạt động thế nào',
      'Theo dõi vị trí',
      'Lịch sử vị trí',
      'How does heartbeat work'
    ],
    answer: 'Safety Monitor gửi vị trí (heartbeat) khoảng mỗi phút khi bật giám sát. Trình duyệt/thiết bị phải cấp quyền vị trí. Lịch sử heartbeat và thống kê chỉ riêng tư cho người dùng đã đăng nhập, có thể xóa từ Cài đặt hoặc trong phần safety.\n\nSafety Monitor sends a location heartbeat about once per minute while monitoring is enabled. History is private and can be cleared from Settings.'
  },

  // ─── SOS & Khẩn cấp ───
  {
    id: 'sos-emergency',
    category: 'sos',
    keywords: ['sos', 'khẩn cấp', 'emergency', 'cấp cứu', 'tai nạn', 'accident', 'an toàn', 'safety', 'nguy hiểm', 'danger'],
    question: 'Cách sử dụng SOS?',
    questionVariants: [
      'How to use SOS?',
      'Emergency feature',
      'Tính năng SOS',
      'Khi khẩn cấp làm gì',
      'Gửi SOS như thế nào',
      'Send SOS',
      'Tôi đang gặp nguy hiểm'
    ],
    answer: '🆘 SmartPlace cung cấp tính năng SOS cho các tình huống khẩn cấp (tai nạn, y tế, an toàn). Bạn có thể:\n1. Chọn loại khẩn cấp và mức độ nghiêm trọng\n2. Mô tả tình huống\n3. Cung cấp vị trí hiện tại\n4. Thêm liên hệ khẩn cấp\n5. Kiểm tra hoặc hủy bản ghi SOS\n\n⚠️ QUAN TRỌNG: SmartPlace KHÔNG thay thế dịch vụ cấp cứu. Trong tình huống nguy hiểm trực tiếp, hãy gọi cơ quan cấp cứu địa phương trước. Xác nhận vị trí và liên hệ khẩn cấp trước khi gửi SOS.\n\n⚠️ SmartPlace is NOT a replacement for local emergency services. In immediate danger, contact emergency services first.'
  },

  // ─── Nhóm ───
  {
    id: 'group-create',
    category: 'group',
    keywords: ['nhóm', 'group', 'tạo nhóm', 'create group', 'mã mời', 'invite code', 'tham gia nhóm', 'join group'],
    question: 'Cách tạo và tham gia nhóm?',
    questionVariants: [
      'How to create a group?',
      'How to join a group?',
      'Tạo nhóm mới',
      'Tham gia nhóm bằng mã mời',
      'Join with invite code',
      'Cách mời người vào nhóm'
    ],
    answer: 'Người dùng Premium có thể:\n- Tạo nhóm mới\n- Tham gia nhóm bằng mã mời (invite code)\n- Xem danh sách nhóm của mình\n- Chia sẻ vị trí hiện tại với nhóm\n- Chat với thành viên nhóm\n\nNhóm phân biệt quyền: chủ nhóm (owner), host và thành viên (member). Chỉ chia sẻ mã mời với người bạn muốn.\n\nCreate a group, join with an invite code, share location, and chat with members. Groups have owner, host, and member permissions.'
  },
  {
    id: 'group-location',
    category: 'group',
    keywords: ['vị trí nhóm', 'group location', 'chia sẻ vị trí', 'share location', 'vị trí thành viên', 'member location', 'vị trí cũ', 'stale location'],
    question: 'Vị trí thành viên nhóm không cập nhật?',
    questionVariants: [
      'Group member location not updating',
      'Stale member location',
      'Vị trí cũ',
      'Không thấy vị trí thành viên',
      'Member location outdated'
    ],
    answer: 'Vị trí chia sẻ có thể bị cũ nếu thành viên đã tắt quyền vị trí hoặc ngừng đồng bộ. Hãy:\n1. Làm mới giao diện nhóm\n2. Yêu cầu thành viên kiểm tra quyền vị trí\n\nShared locations may be stale if a member disabled location access. Refresh the group view and ask the member to check location permission.'
  },
  {
    id: 'group-chat',
    category: 'group',
    keywords: ['chat nhóm', 'group chat', 'tin nhắn', 'message', 'không nhận tin', 'chat lỗi', 'chat not working'],
    question: 'Chat nhóm không hoạt động?',
    questionVariants: [
      'Group chat not working',
      'Cannot send messages',
      'Chat không cập nhật',
      'Tin nhắn không gửi được',
      'Chat error'
    ],
    answer: 'Nếu chat nhóm không cập nhật:\n1. Kiểm tra kết nối internet\n2. Đóng và mở lại trang nhóm\n3. Thử lại\n\nIf group chat does not update, verify internet connection, reopen the group, and try again.'
  },

  // ─── Thông báo & Cài đặt ───
  {
    id: 'settings-notification',
    category: 'settings',
    keywords: ['thông báo', 'notification', 'cài đặt', 'settings', 'cấu hình', 'tùy chọn', 'preferences', 'bật tắt thông báo'],
    question: 'Cài đặt thông báo ở đâu?',
    questionVariants: [
      'Where are notification settings?',
      'How to change notifications?',
      'Tùy chỉnh thông báo',
      'Bật tắt thông báo',
      'Notification preferences',
      'Cài đặt ở đâu'
    ],
    answer: 'Trong phần Cài đặt (Settings), bạn có thể quản lý:\n- 🔔 Thông báo cập nhật vị trí nhóm\n- 🌤️ Gợi ý nhạy cảm thời tiết\n- 📊 Tóm tắt chuyến đi hàng tuần\n\nBảng thông báo cho phép xem, đánh dấu đã đọc (một hoặc tất cả), và xóa thông báo.\n\nNotification preferences include group location updates, weather-sensitive recommendations, and weekly trip summaries.'
  },
  {
    id: 'settings-privacy',
    category: 'settings',
    keywords: ['riêng tư', 'privacy', 'quyền riêng tư', 'bảo mật', 'chia sẻ vị trí', 'gps timeline', 'dòng thời gian'],
    question: 'Cài đặt quyền riêng tư có gì?',
    questionVariants: [
      'What privacy settings are available?',
      'Privacy options',
      'Cài đặt bảo mật',
      'Tùy chọn quyền riêng tư',
      'Privacy controls'
    ],
    answer: 'Cài đặt quyền riêng tư bao gồm:\n- 📝 Sử dụng văn bản ý định tìm kiếm\n- 📍 Chia sẻ vị trí chính xác\n- 📅 Lưu trữ dòng thời gian GPS\n\nPrivacy settings cover use of intent text, precise location sharing, and keeping the GPS timeline.'
  },
  {
    id: 'settings-save-error',
    category: 'settings',
    keywords: ['lưu cài đặt', 'save settings', 'không lưu được', 'settings not saving', 'cài đặt bị hoàn lại', 'settings reverted'],
    question: 'Cài đặt không lưu được?',
    questionVariants: [
      'Settings not saving',
      'Changes keep reverting',
      'Không lưu được cài đặt',
      'Cài đặt bị reset',
      'Settings error'
    ],
    answer: 'Sau khi thay đổi cài đặt, hãy chờ trạng thái "đã lưu" hiện lên. Nếu thay đổi bị hoàn lại:\n1. Tải lại trang\n2. Thử lại một lần nữa\n3. Nếu vẫn không được, gửi bộ phận hỗ trợ ảnh chụp màn hình và tên cài đặt bị lỗi\n\nAfter changing a setting, wait for the saved state. If it reverts, refresh and try again. Send support a screenshot and the setting name if it still fails.'
  },

  // ─── Thanh toán & Gói nâng cấp ───
  {
    id: 'payment-plans',
    category: 'payment',
    keywords: ['gói', 'plan', 'nâng cấp', 'upgrade', 'plus', 'premium', 'thanh toán', 'payment', 'vnpay', 'giá', 'price'],
    question: 'Các gói nâng cấp là gì?',
    questionVariants: [
      'What are the upgrade plans?',
      'Plus vs Premium',
      'Nâng cấp tài khoản',
      'Gói Plus',
      'Gói Premium',
      'Cách nâng cấp',
      'How to upgrade',
      'Pricing'
    ],
    answer: 'SmartPlace hỗ trợ gói Plus và Premium thông qua VNPay. Trang thanh toán sẽ hiển thị gói đã chọn và số tiền trước khi bạn xác nhận. Bạn có thể xem lại hóa đơn trong Cài đặt.\n\n⚠️ Không chỉnh sửa thông tin trả về thanh toán hoặc chia sẻ thông tin thanh toán trong chat.\n\nSmartPlace supports Plus and Premium upgrades through VNPay. Review invoices in Settings.'
  },
  {
    id: 'payment-issue',
    category: 'payment',
    keywords: ['lỗi thanh toán', 'payment error', 'thanh toán thành công nhưng', 'payment successful but', 'gói không cập nhật', 'plan not updated', 'hóa đơn', 'invoice'],
    question: 'Thanh toán thành công nhưng gói chưa cập nhật?',
    questionVariants: [
      'Payment successful but plan not updated',
      'Paid but no upgrade',
      'Thanh toán rồi nhưng chưa nâng cấp',
      'Invoice issue',
      'Payment problem',
      'Lỗi thanh toán'
    ],
    answer: 'Nếu thanh toán thành công nhưng gói chưa cập nhật:\n1. Đăng xuất và đăng nhập lại\n2. Kiểm tra trạng thái hóa đơn trong Cài đặt\n3. Nếu vẫn lỗi, liên hệ bộ phận hỗ trợ SmartPlace với: số hóa đơn, thời gian thanh toán, gói đã chọn, và ảnh chụp màn hình\n\n⚠️ KHÔNG gửi mật khẩu, mã PIN ngân hàng, mã bảo mật thẻ hoặc mã xác minh trong chat.\n\nSign out and sign in again, check invoice status. Contact support with invoice number, payment time, selected plan, and screenshot. Never share passwords, PINs, or security codes.'
  },

  // ─── Chatbot ───
  {
    id: 'chatbot-info',
    category: 'chatbot',
    keywords: ['chatbot', 'trợ lý', 'assistant', 'AI', 'hỗ trợ', 'support', 'bot', 'tính năng chatbot'],
    question: 'Chatbot hỗ trợ có thể làm gì?',
    questionVariants: [
      'What can the chatbot do?',
      'Chatbot features',
      'Chatbot có thể giúp gì',
      'Trợ lý AI làm được gì',
      'Bot hỗ trợ'
    ],
    answer: 'Chatbot SmartPlace trả lời các câu hỏi về cách sử dụng và khắc phục sự cố ứng dụng. Chatbot CÓ THỂ hướng dẫn các bước thao tác trong app.\n\n❌ Chatbot KHÔNG THỂ:\n- Thay đổi dữ liệu tài khoản\n- Thực hiện thanh toán\n- Gửi yêu cầu SOS\n- Thêm địa điểm\n- Thực hiện thao tác quản trị\n\nKhi vấn đề cần điều tra hệ thống, hãy cung cấp ảnh chụp màn hình, thời gian, trang đang dùng và thao tác đã thực hiện.'
  }
];

/**
 * Suggested questions shown to users when they open the chatbox.
 */
const suggestedQuestions = [
  { text: '🔍 Tìm địa điểm gần đây', query: 'Gợi ý địa điểm hoạt động như thế nào?' },
  { text: '🔑 Đổi mật khẩu', query: 'Làm sao đổi mật khẩu?' },
  { text: '📍 Lỗi GPS', query: 'GPS không hoạt động, phải làm sao?' },
  { text: '🆘 Cách dùng SOS', query: 'Cách sử dụng SOS?' },
  { text: '💳 Nâng cấp gói', query: 'Các gói nâng cấp là gì?' },
  { text: '👥 Tạo nhóm', query: 'Cách tạo và tham gia nhóm?' }
];

export { supportKnowledge, suggestedQuestions };
