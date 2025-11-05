// api/generate.js (새로운 최종 버전)
// 'Prefer: wait'를 사용하는 더 간단한 방식입니다.
// 'version' ID와 'while' 반복문이 모두 필요 없습니다.

export default async function handler(req, res) {
    
    // 1. Vercel 대시보드에서 API 키를 가져옵니다.
    const REPLICATE_API_KEY = process.env.REPLICATE_API_KEY;

    // 2. 프론트엔드에서 'prompt' 값을 받습니다.
    const { prompt } = req.body;

    if (!prompt) {
        return res.status(400).json({ message: '프롬프트가 없습니다.' });
    }

    try {
        // --- (★ 핵심 ★) ---
        // 'Prefer: wait' 헤더를 사용해, 결과가 나올 때까지 기다립니다.
        // 주소도 모델 '전용 주소'로 변경합니다.
        const response = await fetch('https://api.replicate.com/v1/models/google/imagen-4-fast/predictions', {
            method: 'POST',
            headers: {
                'Authorization': `Token ${REPLICATE_API_KEY}`,
                'Content-Type': 'application/json',
                'Prefer': 'wait' // 👈 이 헤더가 핵심입니다!
            },
            body: JSON.stringify({
                input: {
                    prompt: prompt,
                    aspect_ratio: "4:3" // (예제에 있던 값 추가)
                }
                // 'version' 키가 필요 없습니다!
            })
        });
        // ------------------

        if (!response.ok) {
            const errorDetails = await response.text(); // 더 자세한 에러 확인
            throw new Error(`API 요청 실패: ${response.statusText} (세부: ${errorDetails})`);
        }

        // 'wait'를 사용했으므로, 반복문(while) 없이 바로 결과(prediction)를 받습니다.
        const prediction = await response.json();

        // 3. 최종 결과를 프론트엔드로 전송합니다.
        if (prediction.status === 'succeeded') {
            res.status(200).json({ imageUrl: prediction.output[0] });
        } else {
            res.status(500).json({ message: `이미지 생성 실패: ${prediction.error}` });
        }

    } catch (error) {
        console.error('서버 내부 오류:', error);
        res.status(500).json({ message: error.message || '서버 내부 오류가 발생했습니다.' });
    }
}