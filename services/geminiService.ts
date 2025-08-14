
import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import type { Evaluation, Worker, Job, Payment, Project } from '../types';

// IMPORTANT: This service assumes the API key is set in the environment variables.
// Do not add any UI for entering the API key.
const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  console.warn("API_KEY environment variable not set. AI features will be disabled.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY! });

const model = "gemini-2.5-flash";

export const analyzeTeamPerformance = async (evaluations: Evaluation[]): Promise<string> => {
  if (!API_KEY) return "Tính năng AI bị vô hiệu hóa. Vui lòng cấu hình API key.";

  const prompt = `
    Bạn là một trợ lý quản lý dự án cho công ty nhôm kính Amador. 
    Dựa trên dữ liệu đánh giá hiệu suất các đội thợ dưới đây, hãy đưa ra phân tích chi tiết.

    Yêu cầu:
    1.  Xác định "Top 3 đội thợ xuất sắc nhất" nên được ưu tiên cho các dự án quan trọng sắp tới. Nêu rõ lý do tại sao (dựa vào điểm trung bình, thái độ, tay nghề).
    2.  Xác định "Top 3 đội thợ cần cải thiện" đang có hiệu suất yếu nhất. Đề xuất các giải pháp cụ thể để giúp họ cải thiện (ví dụ: cần trao đổi thêm, cần đào tạo kỹ thuật, kiểm tra lại thái độ).
    3.  Trình bày kết quả dưới dạng markdown, rõ ràng, chuyên nghiệp và súc tích.

    Dữ liệu đánh giá:
    ${JSON.stringify(evaluations, null, 2)}
  `;

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
        model: model,
        contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error analyzing team performance:", error);
    return "Đã xảy ra lỗi khi phân tích dữ liệu. Vui lòng thử lại.";
  }
};

export const generatePhotoRequestMessage = async (): Promise<string> => {
    if (!API_KEY) return "Tính năng AI bị vô hiệu hóa. Vui lòng cấu hình API key.";
    
    const prompt = `
        Soạn một tin nhắn văn bản chuyên nghiệp nhưng thân thiện bằng tiếng Việt để gửi cho đội trưởng đội thợ.
        Mục đích: Yêu cầu họ gửi 2-3 ảnh cập nhật tiến độ công việc trong ngày tại công trình.
        Tin nhắn cần rõ ràng về các loại ảnh cần chụp:
        - Ảnh chụp cận cảnh khung nhôm đã lắp đặt.
        - Ảnh chụp mảng kính vừa được lắp vào.
        - Một ảnh chụp tổng thể khu vực làm việc để thấy tiến độ chung.
        
        Giọng văn: Tích cực, động viên.
    `;
    
    try {
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: model,
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error("Error generating photo request message:", error);
        return "Lỗi khi tạo tin nhắn mẫu. Vui lòng thử lại.";
    }
};

export const planJourney = async (startAddress: string, endAddress: string, teamName: string): Promise<string> => {
  if (!API_KEY) return JSON.stringify({ error: "Tính năng AI bị vô hiệu hóa. Vui lòng cấu hình API key." });

  const prompt = `
    Bạn là một chuyên gia hoạch định lộ trình cho công ty nhôm kính Amador tại TP. Hồ Chí Minh.
    Nhiệm vụ của bạn là cung cấp một kế hoạch di chuyển chi tiết cho đội thợ "${teamName}" đi từ điểm A đến điểm B.

    Thông tin chuyến đi:
    - Điểm xuất phát (A): ${startAddress}
    - Điểm đến (B): ${endAddress}
    - Phương tiện: Xe bán tải.

    Yêu cầu đầu ra:
    Bạn PHẢI trả lời bằng một đối tượng JSON tuân thủ schema đã cho.
    1.  Trong 'textPlan', tạo một kế hoạch di chuyển dưới dạng markdown. Kế hoạch này nên bao gồm:
        - Lộ trình tối ưu: Các trục đường chính cần đi qua.
        - Thời gian di chuyển ước tính, cân nhắc kẹt xe giờ hành chính.
    2.  Trong 'locations', cung cấp một mảng các địa điểm:
        - Phải có điểm 'start' và 'end' với tọa độ chính xác.
        - Gợi ý 1-2 'gas' (trạm xăng) lớn, uy tín trên lộ trình.
        - Gợi ý 1-2 'shop' (cửa hàng vật tư xây dựng/nhôm kính) gần điểm đến.
        - Gợi ý 1-2 'food' (quán ăn bình dân) gần điểm đến.
        - Đối với mỗi địa điểm, hãy cung cấp tên, địa chỉ đầy đủ và tọa độ địa lý (latitude, longitude) chính xác nhất có thể.
  `;

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
        model: model,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    textPlan: {
                        type: Type.STRING,
                        description: "Kế hoạch di chuyển chi tiết dưới dạng markdown."
                    },
                    locations: {
                        type: Type.ARRAY,
                        description: "Danh sách các địa điểm trên lộ trình.",
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                type: {
                                    type: Type.STRING,
                                    enum: ['start', 'end', 'gas', 'shop', 'food'],
                                    description: "Loại địa điểm."
                                },
                                name: {
                                    type: Type.STRING,
                                    description: "Tên của địa điểm."
                                },
                                address: {
                                    type: Type.STRING,
                                    description: "Địa chỉ đầy đủ của địa điểm."
                                },
                                latitude: {
                                    type: Type.NUMBER,
                                    description: "Vĩ độ (Latitude) của địa điểm."
                                },
                                longitude: {
                                    type: Type.NUMBER,
                                    description: "Kinh độ (Longitude) của địa điểm."
                                }
                            },
                            required: ["type", "name", "address", "latitude", "longitude"]
                        }
                    }
                },
                required: ["textPlan", "locations"]
            },
        }
    });
    return response.text;
  } catch (error) {
    console.error("Error planning journey:", error);
    return JSON.stringify({ error: "Đã xảy ra lỗi khi hoạch định lộ trình. Vui lòng thử lại." });
  }
};

export const suggestTeamForJob = async (jobInfo: { task: string; address: string; notes: string; }, workers: Worker[], allJobs: Job[]): Promise<string> => {
    if (!API_KEY) return JSON.stringify({ error: "Tính năng AI bị vô hiệu hóa. Vui lòng cấu hình API key." });

    // Find teams that are already busy
    const busyTeams = allJobs.filter(j => j.status === 'Đang làm').map(j => j.teamName);
    const availableWorkers = workers.filter(w => !busyTeams.includes(w.name));

    const prompt = `
    Bạn là một điều phối viên dự án xuất sắc của công ty nhôm kính Amador.
    Nhiệm vụ của bạn là đề xuất đội thợ phù hợp nhất cho một công việc mới dựa trên thông tin được cung cấp.

    **Thông tin công việc mới:**
    - Hạng mục công việc: ${jobInfo.task}
    - Địa chỉ: ${jobInfo.address}
    - Ghi chú thêm: ${jobInfo.notes}

    **Danh sách các đội thợ có sẵn (không bận):**
    ${JSON.stringify(availableWorkers, null, 2)}

    **Yêu cầu:**
    Hãy phân tích và đề xuất tối đa 3 đội thợ phù hợp nhất từ danh sách trên.
    Với mỗi đề xuất, hãy cung cấp một lý do rõ ràng, ngắn gọn giải thích tại sao họ là lựa chọn tốt.
    Hãy cân nhắc các yếu tố:
    1.  **Kinh nghiệm và chuyên môn:** So khớp mô tả công việc với kinh nghiệm và ghi chú của đội thợ.
    2.  **Khu vực hoạt động:** Ưu tiên các đội có khu vực hoạt động gần với địa chỉ công trình.
    3.  **Quy mô đội:** Đảm bảo quy mô đội phù hợp với tính chất công việc (nếu có thể suy ra).

    Hãy trả lời theo định dạng JSON được chỉ định trong schema.
  `;

    try {
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        suggestions: {
                            type: Type.ARRAY,
                            description: "Danh sách các đội thợ được đề xuất.",
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    teamName: {
                                        type: Type.STRING,
                                        description: "Tên của đội thợ được đề xuất."
                                    },
                                    reason: {
                                        type: Type.STRING,
                                        description: "Lý do tại sao đội này được đề xuất."
                                    }
                                },
                                required: ["teamName", "reason"]
                            }
                        }
                    },
                    required: ["suggestions"]
                },
            }
        });
        return response.text;
    } catch (error) {
        console.error("Error suggesting team for job:", error);
        return JSON.stringify({ error: "Đã xảy ra lỗi khi đề xuất đội thợ. Vui lòng thử lại." });
    }
};

export const analyzeImageQuality = async (imageUrl: string, projectName: string): Promise<string> => {
  if (!API_KEY) return "Tính năng AI bị vô hiệu hóa. Vui lòng cấu hình API key.";

  try {
    const fetchAndEncode = async (url: string) => {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const blob = await response.blob();
      const mimeType = blob.type;
      if (!mimeType.startsWith('image/')) {
        throw new Error(`Fetched content is not an image: ${mimeType}`);
      }
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      return {
        inlineData: {
          data: base64Data,
          mimeType,
        },
      };
    };

    const imagePart = await fetchAndEncode(imageUrl);

    const prompt = `
    Bạn là một chuyên gia giám sát chất lượng thi công cho công ty nhôm kính Amador.
    Phân tích hình ảnh này từ công trình "${projectName}".

    Yêu cầu:
    1.  **Đánh giá chất lượng thi công:** Nhận xét về kỹ thuật lắp đặt, độ hoàn thiện của sản phẩm (khung nhôm, kính).
    2.  **Phát hiện lỗi (nếu có):** Chỉ ra các sai sót tiềm ẩn như vết trầy xước, hở keo, lắp đặt không thẳng hàng, hoặc các vấn đề an toàn.
    3.  **Góp ý cải thiện:** Đề xuất các hành động cần thiết nếu phát hiện lỗi.
    4.  **Đánh giá tổng quan:** Cho điểm chất lượng trên thang 10 và nhận xét chung.

    Trình bày kết quả dưới dạng markdown, súc tích và chuyên nghiệp.
    `;

    const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [{ text: prompt }, imagePart] },
    });

    return response.text;
  } catch (error) {
    console.error("Error analyzing image quality:", error);
    if (error instanceof Error && (error.message.includes('fetch') || error instanceof TypeError)) {
        return "Đã xảy ra lỗi khi tải hình ảnh. Điều này có thể do giới hạn CORS từ nhà cung cấp hình ảnh. Vui lòng thử lại sau.";
    }
    return "Đã xảy ra lỗi khi phân tích hình ảnh. Vui lòng thử lại.";
  }
};


export const getDashboardInsights = async (context: { workers: Worker[], jobs: Job[], payments: Payment[], projects: Project[] }): Promise<string> => {
    if (!API_KEY) return JSON.stringify({ error: "Tính năng AI bị vô hiệu hóa. Vui lòng cấu hình API key." });
    const prompt = `
    Bạn là một trợ lý quản lý dự án thông minh cho công ty Amador. Dựa trên dữ liệu tổng quan sau, hãy xác định các RỦI RO, CƠ HỘI, và TỐI ƯU quan trọng nhất.

    **Dữ liệu hiện tại:**
    - Công trình: ${JSON.stringify(context.projects.map(p => ({id: p.id, name: p.name, status: p.status, endDate: p.endDate})))}
    - Công việc: ${JSON.stringify(context.jobs.map(j => ({id: j.id, projectId: j.projectId, teamName: j.teamName, status: j.status, deadline: j.deadline})))}
    - Thanh toán: ${JSON.stringify(context.payments.map(p => ({id: p.id, projectId: p.projectId, status: p.status, amount: p.contractAmount})))}
    - Đội thợ: ${JSON.stringify(context.workers.map(w => ({id: w.id, name: w.name})))}

    **Yêu cầu:**
    - Cung cấp chính xác 3 insight quan trọng nhất.
    - Mỗi insight phải thuộc một trong ba loại: 'risk', 'opportunity', 'optimization'.
    - Với mỗi insight, cung cấp một 'text' mô tả ngắn gọn và một 'link' để người dùng có thể xem chi tiết. Link phải trỏ đến tab và ID của đối tượng liên quan (itemId cho job, payment, worker; projectId cho project).
    - Ví dụ về link: Một công việc trễ hạn nên link đến tab 'Lịch công việc' và 'itemId' của công việc đó. Một dự án có vấn đề nên link đến tab 'Công trình' và 'projectId' của dự án đó.
    - PHẢI trả lời bằng một đối tượng JSON tuân thủ schema.
    `;
    try {
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        insights: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    id: { type: Type.NUMBER },
                                    type: { type: Type.STRING, enum: ['risk', 'opportunity', 'optimization'] },
                                    text: { type: Type.STRING },
                                    link: {
                                        type: Type.OBJECT,
                                        properties: {
                                            tab: { type: Type.STRING },
                                            itemId: { type: Type.NUMBER },
                                            projectId: { type: Type.NUMBER },
                                        }
                                    }
                                },
                                required: ['id', 'type', 'text']
                            }
                        }
                    },
                    required: ["insights"]
                },
            }
        });
        return response.text;
    } catch (error) {
        console.error("Error getting dashboard insights:", error);
        return JSON.stringify({ error: "Đã xảy ra lỗi khi lấy phân tích từ AI." });
    }
};

export const performAiSearch = async (searchTerm: string, context: { workers: Worker[], jobs: Job[], payments: Payment[], projects: Project[] }): Promise<string> => {
    if (!API_KEY) return JSON.stringify({ error: "Tính năng AI bị vô hiệu hóa. Vui lòng cấu hình API key." });
    const prompt = `
    Bạn là một công cụ tìm kiếm thông minh cho ứng dụng quản lý Amador.
    Dựa trên truy vấn của người dùng và dữ liệu được cung cấp, hãy tìm và trả về các kết quả phù hợp nhất.

    **Truy vấn tìm kiếm:** "${searchTerm}"

    **Dữ liệu để tìm kiếm:**
    - Công trình: ${JSON.stringify(context.projects.map(p => ({id: p.id, name: p.name, address: p.address, status: p.status})))}
    - Công việc: ${JSON.stringify(context.jobs.map(j => ({id: j.id, projectId: j.projectId, task: j.task, teamName: j.teamName, status: j.status})))}
    - Đội thợ: ${JSON.stringify(context.workers.map(w => ({id: w.id, name: w.name, area: w.area, notes: w.notes})))}
    - Thanh toán: ${JSON.stringify(context.payments.map(p => ({id: p.id, projectId: p.projectId, teamName: p.teamName, status: p.status, contractAmount: p.contractAmount})))}

    **Yêu cầu:**
    - Phân tích ngữ nghĩa của truy vấn để hiểu ý định người dùng (ví dụ: "công việc trễ hạn", "đội thợ ở quận 7", "thanh toán của dự án Sala").
    - Trả về tối đa 5 kết quả liên quan nhất.
    - Với mỗi kết quả, cung cấp 'id', 'type', 'title', 'subtitle', và 'link'.
    - 'type' phải là một trong các giá trị: 'Đội thợ', 'Công việc', 'Thanh toán', 'Công trình'.
    - 'link' phải trỏ đến tab và itemId của kết quả đó để điều hướng.
    - PHẢI trả lời bằng một đối tượng JSON tuân thủ schema.
    `;
    try {
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        results: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    id: { type: Type.NUMBER },
                                    type: { type: Type.STRING, enum: ['Đội thợ', 'Công việc', 'Thanh toán', 'Công trình'] },
                                    title: { type: Type.STRING },
                                    subtitle: { type: Type.STRING },
                                    link: {
                                        type: Type.OBJECT,
                                        properties: {
                                            tab: { type: Type.STRING },
                                            itemId: { type: Type.NUMBER }
                                        },
                                        required: ['tab', 'itemId']
                                    }
                                },
                                required: ['id', 'type', 'title', 'subtitle', 'link']
                            }
                        }
                    },
                    required: ["results"]
                }
            }
        });
        return response.text;
    } catch (error) {
        console.error("Error with AI search:", error);
        return JSON.stringify({ error: "Đã xảy ra lỗi khi thực hiện tìm kiếm AI." });
    }
};

export const generateStatusUpdateMessage = async (formData: any): Promise<string> => {
    if (!API_KEY) return "Tính năng AI bị vô hiệu hóa. Vui lòng cấu hình API key.";

    const questions = Object.entries(formData.questions)
        .filter(([, value]) => value)
        .map(([key]) => {
            switch(key) {
                case 'progress': return '- Tiến độ hiện tại (% hoàn thành).';
                case 'milestones': return '- Các mốc quan trọng đã đạt được.';
                case 'eta': return '- Thời gian hoàn thành dự kiến.';
                case 'blockers': return '- Các trở ngại/rủi ro đang gặp phải (nếu có).';
                case 'remainingScope': return '- Các hạng mục/tính năng còn lại trong phạm vi.';
                case 'futureScope': return '- Các tính năng có thể bổ sung trong tương lai.';
                case 'needsSupport': return '- Các vấn đề cần hỗ trợ để đẩy nhanh tiến độ.';
                default: return '';
            }
        }).join('\n');

    const prompt = `
    Bạn là một chuyên gia giao tiếp và quản lý dự án. Hãy soạn một thông điệp để hỏi về tình trạng tiến độ công việc dựa trên các thông tin sau:

    **Thông tin cơ bản:**
    - Tên công việc/dự án: ${formData.projectName}
    - Mô tả thêm: ${formData.description || "Không có"}

    **Bối cảnh:**
    - Người gửi (vai trò): ${formData.userRole}
    - Người nhận (vai trò/tên): ${formData.recipient}
    - Mục đích: ${formData.purpose.join(', ')}

    **Nội dung cần hỏi:**
    ${questions}

    **Yêu cầu về định dạng và ngữ điệu:**
    - Kênh giao tiếp: ${formData.channel}
    - Ngữ điệu: ${formData.tone}
    - Thời hạn phản hồi mong muốn: ${formData.deadline || "Sớm nhất có thể"}
    - Thông điệp cần chuyên nghiệp, rõ ràng, đi thẳng vào vấn đề nhưng vẫn giữ thái độ hợp tác.
    - Nếu kênh là "Email", hãy bao gồm cả dòng "Tiêu đề:".

    Hãy tạo ra nội dung thông điệp hoàn chỉnh.
    `;
    try {
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: model,
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error("Error generating status update message:", error);
        return "Đã xảy ra lỗi khi tạo thông điệp. Vui lòng thử lại.";
    }
};

// These functions are imported in App.tsx but not yet used.
// Providing dummy implementations to prevent future errors if they are wired up.
export const summarizeReports = async (): Promise<string> => {
    if (!API_KEY) return "AI is disabled.";
    return "Report summary feature is not implemented yet.";
}

export const estimateJobCost = async (): Promise<string> => {
    if (!API_KEY) return "AI is disabled.";
    return "Job cost estimation feature is not implemented yet.";
}

export const getAiChatResponse = async (): Promise<string> => {
    if (!API_KEY) return "AI is disabled.";
    return "AI chat feature is not implemented yet.";
}
