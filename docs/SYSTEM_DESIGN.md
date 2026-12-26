# 1. Problem Analysis

### 1.1. Khơi gợi yêu cầu và Đặt vấn đề (Clarification & Requirements Elicitation)

**Tóm tắt dự án**
Hệ thống là một luồng xử lý dữ liệu (Data Pipeline) kết hợp thuật toán tính điểm nội suy. Nhiệm vụ của nó là gợi ý địa điểm theo thời gian thực dựa trên 3 trụ cột: Vị trí địa lý, Ngữ cảnh thời tiết/an toàn, và Sở thích cá nhân.

**Các vấn đề thực tế đang tồn tại (Pain points)**
* **Thời tiết thất thường:** Các ứng dụng hiện tại không tự động thay đổi gợi ý nơi trú ẩn khi người dùng bất chợt gặp bão hoặc tia UV đạt mức nguy hiểm.
* **Dữ liệu thiếu chính xác:** Rất nhiều quán ăn trên bản đồ không cập nhật giờ mở cửa, đã đóng cửa vĩnh viễn hoặc có các lượt đánh giá ảo, gây ảnh hưởng xấu đến trải nghiệm người dùng.
* **Tìm kiếm theo không gian (Vibe):** Người dùng mất quá nhiều thời gian để đọc từng đánh giá khi muốn tìm các địa điểm có đặc trưng cụ thể (ví dụ: không gian yên tĩnh, có wifi mạnh để làm việc).

**Yêu cầu chức năng (Functional Requirements)**
* Thu thập và tiền xử lý dữ liệu địa điểm, thời tiết theo thời gian thực.
* Lọc và đề xuất danh sách địa điểm phù hợp theo vị trí, điều kiện thời tiết và sở thích của người dùng.
* Phân tích ngôn ngữ tự nhiên từ các đánh giá để rút ra đặc điểm ẩn của không gian quán.

**Yêu cầu phi chức năng (Non-functional Requirements)**
* Tốc độ phản hồi nhanh, độ trễ hệ thống thấp.
* Hệ thống có khả năng chịu tải tốt và mở rộng linh hoạt khi lượng truy cập tăng.
* Kết quả gợi ý phải có độ chính xác và tính cá nhân hóa cao.

---

### 1.2. Phân tích các bên liên quan (Stakeholder Mapping)

| Stakeholder (Bên liên quan) | Role (Vai trò) | Needs (Nhu cầu) | Influence (Độ ảnh hưởng) | Interest (Độ quan tâm) | Priority (Mức độ ưu tiên) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Khách du lịch, người dân địa phương | Người dùng chính | Gợi ý chính xác, an toàn; trải nghiệm ứng dụng mượt mà, phản hồi nhanh. | Thấp | Cao | Keep Informed |
| Chủ nhà hàng, quán cafe, điểm vui chơi | Chủ địa điểm | Được hệ thống đánh giá khách quan, cập nhật đúng trạng thái và khung giờ mở cửa. | Trung bình | Cao | Keep Informed |
| Lập trình viên, Data Scientist | Đội ngũ phát triển | Kiến trúc hệ thống tách bạch, dễ bảo trì, quy trình thuật toán rõ ràng, dễ viết kiểm thử. | Cao | Cao | Manage Closely |
| Google Maps API, Weather API | Đơn vị cung cấp dữ liệu | Tuân thủ giới hạn Quota, có cơ chế lưu trữ đệm (caching) để tránh gọi API liên tục. | Cao | Thấp | Keep Satisfied |

---

### 1.3. Định nghĩa bài toán (Elements of a Well-defined Problem)

**Input / Initial states (Đầu vào)**
* **Ngữ cảnh của người dùng:** Tọa độ vị trí hiện tại, tình trạng thời tiết thực tế, mức độ ưu tiên đối với các sở thích cá nhân, và khung thời gian hiện tại.
* **Tập dữ liệu địa điểm:** Tọa độ địa lý, điểm đánh giá trung bình trên Google, khung giờ hoạt động, trạng thái đóng/mở cửa, và các đặc trưng không gian được chiết xuất từ ngôn ngữ tự nhiên (độ ồn, chất lượng wifi, không gian trong nhà hay ngoài trời).

**Output / Goal states (Đầu ra)**
* Danh sách Top K địa điểm (mặc định là 5) đã được sắp xếp giảm dần theo mức độ phù hợp nhất với vị trí, tình hình thời tiết và sở thích của người dùng.

**Operators (Các bước xử lý và biến đổi)**
* **Lọc theo không gian (Geo-filtering):** Chỉ chọn các địa điểm nằm trong bán kính 3km xung quanh người dùng dựa trên tính toán khoảng cách đường chim bay.
* **Lọc cứng theo điều kiện (Hard-filtering):** Loại bỏ các địa điểm không hoạt động trong khung giờ hiện tại. Bắt buộc lọc lấy các địa điểm không gian trong nhà nếu thời tiết xấu (mưa, bão, chỉ số UV nguy hiểm).
* **Đánh giá và tính điểm (Scoring Function):** Thuật toán sẽ tính điểm dựa trên sự kết hợp của ba yếu tố chính là độ tương đồng sở thích, điểm đánh giá trên nền tảng, và khoảng cách địa lý. Trọng số của ba yếu tố này không cố định mà sẽ linh hoạt thay đổi tùy thuộc vào tình trạng thời tiết (ví dụ: khi có bão, yếu tố khoảng cách gần và an toàn sẽ lấn át yếu tố sở thích).

**Evaluation Function (Tiêu chí đánh giá mức độ thành công)**
* **Độ chính xác (Relevance):** Tỷ lệ các địa điểm phù hợp thực tế trong Top 5 kết quả trả về phải vượt mức 55%.
* **Độ trễ (Latency):** Thời gian phản hồi từ lúc hệ thống nhận tọa độ tới khi trả về danh sách kết quả phải dưới 1500ms.
* **Khả năng mở rộng (Scaling):** Đảm bảo xử lý ổn định 20 lượt truy cập cùng lúc trong giai đoạn Alpha và 200 lượt trong giai đoạn Public Beta.

**Constraints (Ràng buộc hệ thống)**

| Loại ràng buộc | Chi tiết ràng buộc |
| :--- | :--- |
| **Performance (Hiệu năng)** | Thời gian phản hồi API buộc phải dưới 1500ms. Đảm bảo chịu tải 200 CCU (Public Beta). |
| **Resource (Tài nguyên)** | Bị giới hạn số lượng request khi gọi ra các API bên ngoài. Bắt buộc áp dụng cơ chế Caching dữ liệu. Thử nghiệm giới hạn trong 1-2 thành phố. |
| **Technical (Kỹ thuật)** | Bắt buộc sử dụng cơ chế chia lưới địa lý (geo-hash) để lưu trữ bộ đệm theo vùng với vòng đời 30 phút. Bộ đệm phải bị xóa ngay lập tức khi API thời tiết báo có thay đổi. |
| **Data (Dữ liệu)** | Bắt buộc dùng API dịch thuật để chuyển đổi dữ liệu tiếng Việt sang tiếng Anh trước khi đưa vào mô hình AI xử lý đánh giá. |

**Technically Executable (Tính khả thi kỹ thuật)**
* Dự án hoàn toàn khả thi. Hệ thống sử dụng các nền tảng API uy tín có sẵn kết hợp với mô hình xử lý văn bản (NLP) đã được huấn luyện trước để bóc tách dữ liệu đặc trưng. 

---

### 1.4. Ranh giới và Các trường hợp ngoại lệ (Scope & Edge Cases)

**Phạm vi hệ thống (Scope Boundaries)**
* **Trong phạm vi (In-scope):** Xây dựng luồng gợi ý địa điểm, phân tích sắc thái văn bản (ABSA), hệ thống kiểm tra an toàn người dùng (Heartbeat), và tính năng xác thực tài khoản.
* **Ngoài phạm vi (Out-of-scope):** Hệ thống thanh toán (Billing), tính năng mạng xã hội, chia sẻ bình luận giữa các người dùng với nhau.

**Các trường hợp ngoại lệ (Edge Cases)**
* **Địa điểm bị báo cáo đóng cửa:** Vẫn cho phép hiển thị nhưng hạ điểm số thuật toán xuống mức cực thấp và hiển thị cảnh báo cho người dùng (đề phòng thông tin trên bản đồ chưa được cập nhật kịp).
* **Không có dữ liệu giờ mở cửa:** Giảm một phần điểm số ưu tiên và đính kèm cảnh báo "Chưa xác minh giờ mở cửa".
* **Không tìm thấy địa điểm thỏa mãn bộ lọc:** Kích hoạt luồng phản hồi dự phòng, khuyên người dùng ở yên tại vị trí an toàn hiện tại hoặc đề xuất thêm các danh mục dịch vụ khác.
* **Lỗi hệ thống API thời tiết:** Tự động thử lại vài lần theo độ trễ tăng dần. Nếu vẫn thất bại, hệ thống tự động vô hiệu hóa bộ lọc thời tiết khắc nghiệt và chỉ gợi ý dựa trên khoảng cách và điểm số đánh giá.

### 1.5. Giả định và Rủi ro (Assumptions & Risks)

**Giả định (Assumptions)**
* Người dùng luôn duy trì quyền truy cập vị trí (GPS) liên tục cho ứng dụng khi đang di chuyển.
* Dữ liệu thô thu thập từ Google Maps phản ánh tương đối chính xác thực trạng của các địa điểm tại thời điểm hiện tại.

**Rủi ro (Risks)**
* Nếu người dùng tắt định vị hoặc đi vào vùng mất sóng, các tính năng cốt lõi sẽ không thể hoạt động.
* Chất lượng dịch thuật tự động có thể làm sai lệch ý nghĩa của các bài đánh giá tiếng Việt, khiến thuật toán bóc tách đặc trưng địa điểm gán nhãn sai cho quán ăn/cafe đó.


---

# 2. Decomposition

### Kịch bản Người dùng (User Stories)

```mermaid
graph LR
    U1[Người đi xe máy] -- "Trú mưa" --> M3[Geo & Context] & M4[Scoring]
    U2[Freelancer] -- "Tìm Vibe" --> M2[NLP Extraction] & M4[Scoring]
    U3[Khách du lịch] -- "An toàn" --> M5[Safety & Trigger]
```

### Module Decomposition

**Nhóm A — Thu thập & Xử lý dữ liệu (Data Pipeline)**

1. **Data Ingestion & Preprocessing**
  - **Input**: Raw JSON/Text (Google Maps API, Reviews).
  - **Xử lý**:
    - Làm sạch text (Tokenization).
    - Chuẩn hóa thông số về thang đo $[0, 1]$.
    - Khử trùng lặp (Deduplication) dựa trên tọa độ và tên quán.
  - **Output**: Dữ liệu đã chuẩn hóa sẵn sàng cho Pipeline.

2. **Feature Extraction Pipeline (NLP)**
  - **Input**: Văn bản đánh giá đã qua tiền xử lý.
  - **Xử lý**:
    - Sử dụng mô hình ABSA (Aspect-Based Sentiment Analysis).
    - Trích xuất các khía cạnh ẩn (yên tĩnh, wifi, không gian).
  - **Output**: Vector đặc trưng $P_{nlp}$.

```mermaid
flowchart TD
    Raw[Dữ liệu thô] --> Clean[Làm sạch & Khử trùng]
    Clean --> NLP[Phân tích cảm xúc ABSA]
    NLP --> Vector[Vector đặc trưng P_nlp]
```

**Nhóm B — Phân phối & Gợi ý (Serving)**

3. **Context & Geo-Spatial Filtering**
  - **Input**: Vị trí $U_{loc}$, Thời gian, Thời tiết.
  - **Output**: Danh sách địa điểm thỏa mãn (cách $< 3km$, đang mở cửa, phù hợp thời tiết).

4. **Recommendation Scoring Engine**
  - **Input**: Danh sách địa điểm rút gọn và sở thích người dùng.
  - **Xử lý**: Tính điểm phù hợp dựa trên tích vô hướng giữa sở thích và đặc trưng quán.
  - **Output**: Danh sách Top K địa điểm.

**Nhóm C — Nền tảng người dùng (User Platform)**

5. **Safety & Trigger Event**
  - **Input**: Tín hiệu Heartbeat (ID, tọa độ, timestamp).
  - **Logic**: Nếu mất tín hiệu quá thời gian $\Delta t$:
    - Thử thông báo cho User.
    - Nếu thất bại $\rightarrow$ Kích hoạt thông báo khẩn cấp tới người nhà.

6. **User Authentication**
  - **Input**: Login Info / JWT.
  - **Output**: Access Token mới và quản lý Session (Revoke thiết bị cũ).

---

### Utility Decomposition

1. **time_util**
  - **isOpen()**: Xử lý logic giờ mở cửa, bao gồm cả các ca qua đêm.
  - **Standardizer()**: Đồng bộ mọi múi giờ về UTC+7.

2. **geo_util**
  - **Geocoding**: Chuyển địa chỉ văn bản thành tọa độ $[lat, lng]$.
  - **Haversine Calculator**: Tính khoảng cách đường chim bay giữa 2 điểm.
    - *Công thức rút gọn*: $d = 2R \cdot \arcsin(\sqrt{a})$ (Trong đó $a$ phụ thuộc vào sự chênh lệch tọa độ).

3. **math_util**
  - **Normalization**: Đưa giá trị về đoạn $[0, 1]$ theo công thức:
    $$x_{norm} = \frac{x - min}{max - min}$$
  - **Vector Operations**: Tính toán tích vô hướng để xếp hạng.

4. **validation_util**
  - **Schema Validator**: Kiểm tra tính hợp lệ của dữ liệu đầu vào (ví dụ: tọa độ phải nằm trong giới hạn, tổng trọng số sở thích bằng 1).

```mermaid
flowchart TD
    subgraph Geo_Util
        A[Địa chỉ] --> B[Tọa độ]
        B --> C[Tính khoảng cách]
    end
    subgraph Math_Util
        D[Giá trị thô] --> E[Chuẩn hóa 0-1]
        E --> F[Tính điểm Vector]
    end
```

---



# 3. Abstraction & Pattern Recognition

### Pattern Recognition

1. **Textual Data Pattern (Mẫu dữ liệu văn bản)**
   - Nhận diện: Mọi địa điểm đều có tập review dạng text thô → cần trích xuất thông tin ẩn thành vector số.
   - Tái sử dụng: Pipeline chung cho mọi Place: Raw Review → ABSA Model → Vector $P_{nlp}$. Cùng một pipeline áp dụng cho cả review tiếng Anh (Yelp) và tiếng Việt (Google Maps, qua Translate API).

2. **Contextual Behavior Pattern (Mẫu hành vi theo ngữ cảnh)**
   - Nhận diện: Khi thời tiết thay đổi, trọng số scoring bị ghi đè theo pattern lặp lại: Nguy hiểm → Distance ↑ Preference ↓, An toàn → Distance ↓ Preference ↑.
   - Tái sử dụng: Một hàm `adjustWeights(weatherContext)` duy nhất trả về bộ trọng số $(\alpha, \beta, \gamma)$ khác nhau tùy ngữ cảnh, dùng chung cho mọi request.

3. **Pipeline Pattern (Mẫu luồng xử lý)**
   - Nhận diện: Luồng xử lý chính luôn tuân theo thứ tự tuyến tính: GPS → Geo-query → Hard-filter → NLP scoring → Sorting → Response.
   - Tái sử dụng: Thiết kế middleware chain (Express.js), mỗi bước là một middleware độc lập, có thể test riêng và hoán đổi thứ tự khi cần.

4. **NLP Training Pattern (Mẫu ETL cho model)**
   - Nhận diện: Quy trình train model lặp lại mỗi khi cần cải thiện: Raw Data → Preprocess → Train → Export artifact → Inference.
   - Tái sử dụng: Artifact model (.pkl/.pt) được tách riêng khỏi backend, có thể retrain và thay thế mà không deploy lại server.

5. **Caching Pattern (Mẫu cache tối ưu)**
   - Nhận diện: Nhiều user cùng khu vực, cùng thời tiết → kết quả gợi ý gần giống nhau.
   - Tái sử dụng: Cache key = hash(geo-cell, weather-flag). TTL 30 phút. Invalidate khi Weather API báo thay đổi. Áp dụng cho mọi endpoint cần scaling.

### Abstraction

Hệ thống sử dụng các tầng trừu tượng để ẩn đi các logic kỹ thuật phức tạp bên trong từng module, cho phép các thành phần giao tiếp thông qua các giao diện (interface) thống nhất và tinh gọn.

#### A. Trừu tượng hóa thực thể (Core Entities)
Hệ thống chuyển đổi các đối tượng thực tế và dữ liệu thô thành các đại diện số học để tối ưu hóa việc tính toán:

* **Địa điểm (Place Abstraction):** Thay vì xử lý hàng nghìn đánh giá văn bản, hệ thống trừu tượng hóa một địa điểm thành một **Vector đặc trưng ($P_{nlp}$)**. Các thuộc tính định tính như "yên tĩnh", "wifi mạnh", "giá rẻ" được định lượng thành các trọng số từ 0 đến 1.
* **Ngữ cảnh người dùng (Context Abstraction):** Toàn bộ các biến số môi trường như tọa độ GPS, tình trạng thời tiết (Mưa, Bão, chỉ số UV) và sở thích cá nhân được đóng gói vào một đối tượng **UserSession** duy nhất làm đầu vào cho mọi logic xử lý.
* **Bộ đệm dữ liệu (Review Cache):** Tách biệt văn bản đánh giá thô khỏi thông tin thực thể địa điểm, giúp tối ưu hóa tài nguyên xử lý cho Pipeline NLP và giảm độ trễ khi truy xuất.

#### B. Phân tầng kiến trúc (Architectural Layers)
Kiến trúc hệ thống được chia thành 4 lớp trừu tượng với trách nhiệm riêng biệt:
1.  **Lớp Giao diện (Presentation - React):** Chịu trách nhiệm hiển thị thông tin và thu thập phản hồi từ người dùng mà không cần biết logic xử lý phía sau.
2.  **Lớp Dịch vụ (Service - Express.js):** Điều phối các yêu cầu (Request), quản lý xác thực JWT và bảo mật phiên làm việc.
3.  **Lớp Nghiệp vụ (Business Logic):** Chứa lõi thuật toán tính điểm nội suy và các quy trình xử lý ngôn ngữ tự nhiên (NLP).
4.  **Lớp Dữ liệu (Data Layer):** Quản lý lưu trữ bền vững trong MongoDB và đóng gói các kết nối với API bên ngoài (Google Maps, Weather API).

#### C. Sơ đồ luồng dữ liệu trừu tượng (Logic Flow)
Sơ đồ dưới đây mô tả cách các thực thể đã được trừu tượng hóa phối hợp để đưa ra kết quả gợi ý:

```mermaid
graph LR
    A[User Session Context] --> B{Scoring Engine}
    C[Place Profile Vectors] --> B
    B --> D[Top K Recommendations]
    
    subgraph "Dữ liệu đã trừu tượng hóa"
    A
    C
    end
    
    subgraph "Xử lý trung tâm"
    B
    end

```
# 4. Algorithm Design

### Quy trình

- Bước 1. Context Trigger — $O(1)$: Xác định ngữ cảnh người dùng (gọi `fetchWeatherWithRetry`, nếu lỗi áp dụng Exponential Backoff tối đa 3 lần). Gọi `adjustWeights(W)` để xác định bộ trọng số $(\alpha, \beta, \gamma)$.
- Bước 2. Geo-Filtering — $O(\log N)$ nhờ chỉ mục 2dsphere: Truy vấn MongoDB `$nearSphere` chọn các địa điểm trong bán kính 3km.
  - Bước 2.1. Nếu địa điểm đã có trong database và `processing_status = NLP_DONE`, dùng trực tiếp `nlpFeatures`. Nếu chưa, đưa vào hàng đợi NLP xử lý bất đồng bộ (async).
- Bước 3. Hard-Filtering — $O(M)$ với $M$ = số ứng viên từ bước 2: Loại địa điểm đóng cửa (hoặc phạt $\times 0.25$), thiếu giờ (phạt $\times 0.8$), bắt buộc indoor nếu mưa/bão/UV.
- Bước 4. Vector Scoring — $O(M \cdot D)$ với $D$ = chiều vector ($D = 3$): Tính $Score(P) = \alpha \cdot (U_{pref} \cdot P_{nlp}) + \beta \cdot R_{google} + \gamma \cdot \frac{1}{1 + distance/1000}$.
- Bước 5. Ranking — $O(M \log M)$: Sắp xếp giảm dần theo Score, trả về Top K.

### Pseudo-code

```
FUNCTION GetRecommendation(UserLocation, WeatherFlags, UserPrefs, TopK=5)

    // Bước 1: Xác định trọng số theo ngữ cảnh
    (α, β, γ) = adjustWeights(WeatherFlags)

    // Bước 2: Geo-filtering (MongoDB $nearSphere, index 2dsphere)
    CandidatePlaces = DB.Places.Find(
        LOCATION IS_NEAR UserLocation
        AND DISTANCE < 3000M
    )

    // Bước 3: Hard-filtering + Edge Case handling
    FilteredPlaces = EMPTY_LIST
    FOR EACH Place IN CandidatePlaces:
        penalty = 1.0

        // Edge Case: Địa điểm đóng cửa → phạt nặng nhưng giữ lại
        IF Place.isOpening == FALSE:
            penalty = 0.25
            Place.warning = "Có thể đã đóng cửa, vui lòng xác minh"

        // Edge Case: Thiếu giờ mở cửa
        ELSE IF Place.hours == NULL:
            penalty = 0.8
            Place.warning = "Chưa xác minh giờ mở cửa"

        // Hard filter: Đóng cửa theo giờ
        ELSE IF NOT isOpen(Place.hours, currentTime):
            CONTINUE  // Bỏ qua

        // Hard filter: Thời tiết xấu → bắt buộc indoor
        IF (WeatherFlags.isRaining OR WeatherFlags.isStorming)
           AND Place.nlpFeatures.fIndoor == FALSE:
            CONTINUE

        Place.penalty = penalty
        FilteredPlaces.APPEND(Place)

    // Edge Case: Không có kết quả
    IF FilteredPlaces.Length == 0:
        RETURN FallbackResponse("Hãy ở yên vị trí an toàn")

    // Bước 4: Scoring (khớp với công thức Phase 1)
    ScoredPlaces = EMPTY_LIST
    FOR EACH Place IN FilteredPlaces:
        distance = haversine(UserLocation, Place.location)
        dotProduct = UserPrefs.wQuiet * Place.nlpFeatures.fQuiet
                   + UserPrefs.wWifi  * Place.nlpFeatures.fWifi
        distanceDecay = 1 / (1 + distance / 1000)
        normalizedRating = Place.googleRating / 5.0

        Score = α * dotProduct + β * normalizedRating + γ * distanceDecay
        FinalScore = Score * Place.penalty
        ScoredPlaces.APPEND({Place, FinalScore})

    // Bước 5: Ranking O(M log M)
    ScoredPlaces = SORT(ScoredPlaces, BY FinalScore DESCENDING)
    RETURN ScoredPlaces[0 : TopK]
```

### Thuật toán phụ

```
FUNCTION haversine(loc1, loc2)
    R = 6_371_000  // bán kính Trái Đất (mét)
    φ1, φ2 = radians(loc1.lat), radians(loc2.lat)
    Δφ = radians(loc2.lat - loc1.lat)
    Δλ = radians(loc2.lng - loc1.lng)
    a = sin(Δφ/2)² + cos(φ1) * cos(φ2) * sin(Δλ/2)²
    c = 2 * atan2(√a, √(1-a))
    RETURN R * c   // khoảng cách tính bằng mét


FUNCTION adjustWeights(WeatherFlags)
    IF WeatherFlags.isStorming:
        RETURN (α=0.0, β=0.0, γ=1.0)   // Bão: chỉ ưu tiên khoảng cách
    IF WeatherFlags.isRaining OR WeatherFlags.isExtremeUv:
        RETURN (α=0.2, β=0.2, γ=0.6)   // Mưa/UV: distance trội
    RETURN (α=0.5, β=0.2, γ=0.3)       // Bình thường: sở thích trội


FUNCTION fetchWeatherWithRetry(lat, lng, maxRetries=3)
    FOR attempt IN 1..maxRetries:
        TRY:
            weather = WeatherAPI.get(lat, lng)
            RETURN weather
        CATCH timeout:
            waitTime = 2^attempt * 1000ms    // 2s, 4s, 8s
            SLEEP(waitTime)
    // Tất cả retry đều thất bại → bỏ qua hard-filtering thời tiết
    RETURN NULL
```

### API path

#### Authentication (Module 6)

- Đăng ký:
  - ``POST /api/v1/auth/register``
  - Body: ``{username, password, phone}``
  - Response ``201``: ``{userId, accessToken}``
- Đăng nhập:
  - ``POST /api/v1/auth/login``
  - Body: ``{username, password}``
  - Response ``200``: ``{userId, accessToken}``
  - Side-effect: Revoke session cũ trên thiết bị khác.
- Xác minh token:
  - ``GET /api/v1/auth/me``
  - Header: ``Authorization: Bearer {accessToken}``
  - Response ``200``: ``{userId, username}`` | ``401`` nếu token hết hạn.

#### User Context (Module 3)

- Cập nhật vị trí hiện tại:
  - ``PUT /api/v1/users/{userId}/location``
  - Body: ``{latitude: Number, longitude: Number}``
  - Response ``200``: ``{success: true}``
- Cập nhật sở thích:
  - ``PUT /api/v1/users/{userId}/preferences``
  - Body: ``{weightQuietness: Number, weightWifi: Number}``
  - Validation: Tổng trọng số phải $\leq 1.0$, mỗi giá trị $\in [0, 1]$.
  - Response ``200``: ``{success: true}`` | ``400`` nếu validation lỗi.

#### Recommendation (Module 4)

- Lấy danh sách gợi ý:
  - ``GET /api/v1/recommendations/places?lat={lat}&lng={lng}&limit=5``
  - Flow: Nhận tọa độ → đọc weatherContext và activePreferences → Geo-filter → Hard-filter → Scoring → Ranking → Response.
  - Response ``200``:
    ```json
    {
      "results": [
        {
          "placeId": "abc123",
          "name": "Cafe Yên",
          "score": 0.87,
          "distance_m": 450,
          "warning": null,
          "reason": "Phù hợp sở thích yên tĩnh, gần vị trí bạn"
        }
      ],
      "meta": {
        "weatherContext": "raining",
        "weightsUsed": {"α": 0.2, "β": 0.2, "γ": 0.6},
        "totalCandidates": 42,
        "filteredTo": 5
      }
    }
    ```
  - Response ``200`` (fallback, không có kết quả):
    ```json
    {
      "results": [],
      "fallback": "Không tìm thấy địa điểm phù hợp. Hãy ở yên vị trí an toàn.",
      "suggestions": []
    }
    ```

#### Places (Module 1)

- Xem chi tiết địa điểm:
  - ``GET /api/v1/places/{placeId}``
  - Response ``200``: PlaceSchema đầy đủ (bao gồm nlpFeatures, hours, reviews).
  - Response ``404``: Không tìm thấy.

#### Safety (Module 5)

- Heartbeat:
  - ``POST /api/v1/safety/heartbeat``
  - Header: ``Authorization: Bearer {accessToken}``
  - Body: ``{latitude: Number, longitude: Number}``
  - Response ``200``: ``{status: "safe", nextPingBefore: ISO_timestamp}``
  - Side-effect: Cập nhật ``lastHeartbeat`` trong DB. Cronjob kiểm tra nếu quá hạn → gửi thông báo.
- Kích hoạt SOS:
  - ``POST /api/v1/safety/sos``
  - Header: ``Authorization: Bearer {accessToken}``
  - Body: ``{latitude, longitude, message?}``
  - Response ``200``: ``{notified: ["0912xxx", "0987xxx"]}``
  - Side-effect: Gửi thông báo khẩn cấp tới emergencyContacts.

# 5. Representation

### Technique cần dùng:

- Data Mining & NLP:
  - Aspect-Based Sentiment Analysis (ABSA): Phân tích cảm xúc theo từng khía cạnh.
  - Zero-shot Transfer Learning: Bởi tập dữ liệu review bằng tiếng Anh -> cần sử dụng các Transformer hiện đại để mô hình hiểu tiếng Việt.
  - Data Preprocessing & TF-IDF/Bags of Words/ Word Embeddings: Làm sạch text & dữ liệu trước khi đưa vào mô hình.
- System Design:
  - Asynchronous Message Queue: Do đợi model xử lí lâu -> update database (có thể đơn giản hơn bằng cách response = Đang phân tích -> edit response = result)
  - Rate Limiting: Tránh user spam quá nhiều (ví dụ chỉ nhận 1 request/ phút từ 1 user để tránh sập web)

### Công nghệ cần dùng:

- Backend:
  - Runtime & Framework: Node.js kết hợp với Express.js.
  - Validation: JOI để validate dữ liệu đầu vào (validate kinh độ/ vĩ độ).
  - Authentication: JWT xác thực user session. Dự án bé nên ném vào localStorage.
- Frontend: React, Figma.
- Database:
  - Main DB: MongoDB.
  - ODM: Mongoose.
- Real-time & SOS: Websockets
- Background Jobs:
  - Cronjob để kiểm tra heartbeat.
- AI & Data Mining:
  - Python.
  - scikit-learn, transformers (Hugging Face)
  - pandas xử lí dữ liệu
- External API:
  - Location: Apify.
  - Weather: WeatherAPI