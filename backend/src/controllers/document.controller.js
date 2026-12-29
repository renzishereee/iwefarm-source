import { Document } from "../models/index.js";
import { Op } from "sequelize";
import Common from "../helpers/Common.js";
import { sendNotification } from "../helpers/notificationOtherHelper.js";
import DocumentOcrService from "../services/DocumentOcrService.js";

const DOCUMENT_TERMS_VERSION = "identity-document-responsibility-v1-2026-06-06";

const REQUIRED_DOCUMENT_FIELDS = [
    ["id_number", "số giấy tờ"],
    ["type", "loại giấy tờ"],
];

const normalizeText = (value) => String(value || "").trim();

const isTruthy = (value) => value === true || value === "true" || value === "1" || value === 1;

const parsePositiveInt = (value) => {
    const number = Number(value);
    return Number.isInteger(number) && number > 0 ? number : null;
};

const parseDateOnly = (value) => {
    const text = normalizeText(value);
    if (!text) return null;

    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
        const parsed = new Date(text);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }

    const vnMatch = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (vnMatch) {
        const [, day, month, year] = vnMatch;
        return new Date(Number(year), Number(month) - 1, Number(day));
    }

    const parsed = new Date(text);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const isExpiredDate = (value) => {
    const expiryDate = parseDateOnly(value);
    if (!expiryDate) return true;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    expiryDate.setHours(0, 0, 0, 0);
    return expiryDate < today;
};

const getMissingDocumentFields = (body) =>
    REQUIRED_DOCUMENT_FIELDS
        .filter(([field]) => !normalizeText(body[field]))
        .map(([, label]) => label);

const formatDocumentType = (type) => {
    switch (type) {
        case 'cccd':
            return 'Căn cước công dân';
        case 'driver-license':
            return 'Giấy phép lái xe';
        case 'passport':
            return 'Hộ chiếu';
        default:
            return 'Tài liệu';
    }
};

const buildDocumentNotificationDetails = (document, statusText) => [
    { label: 'Loại giấy tờ', value: formatDocumentType(document.type) },
    { label: 'Số giấy tờ', value: String(document.id_number || '') },
    { label: 'Họ tên', value: String(document.full_name || '') },
    { label: 'Ngày hết hạn', value: String(document.expiry_date || '') },
    { label: 'Trạng thái', value: statusText },
].filter((item) => item.value);


export const createDocument = async (req, res) => {
    try {
        const {
            id_number,
            type,
            full_name,
            dob,
            gender,
            address,
            issue_date,
            expiry_date,
            issue_place,
            terms_accepted
        } = req.body;
        
        const front_image = req.files?.['front_image']?.[0] || null;
        const behind_image = req.files?.['behind_image']?.[0] || null;
        const user_id = req.user.id;

        const missingFields = getMissingDocumentFields(req.body);
        if (!front_image) missingFields.push('ảnh mặt trước');
        if (!behind_image) missingFields.push('ảnh mặt sau');

        if (missingFields.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Vui lòng nhập đầy đủ thông tin: ${missingFields.join(', ')}`
            });
        }

        if (terms_accepted !== undefined && terms_accepted !== null && terms_accepted !== '' && !isTruthy(terms_accepted)) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng đọc và đồng ý điều khoản trách nhiệm khi tải lên giấy tờ tùy thân'
            });
        }

        if (normalizeText(expiry_date) && isExpiredDate(expiry_date)) {
            return res.status(400).json({ success: false, message: 'Giấy tờ đã hết hạn hoặc ngày hết hạn không hợp lệ' });
        }

        const normalizedIdNumber = normalizeText(id_number);
        
        const [existingDoc, duplicateDoc] = await Promise.all([
            Document.findOne({
                where: {
                    user_id,
                    is_approved: { [Op.in]: ['pending', 'approved'] }
                }
            }),
            Document.findOne({
                where: {
                    id_number: normalizedIdNumber,
                    user_id: { [Op.ne]: user_id },
                    is_approved: { [Op.in]: ['pending', 'approved'] }
                }
            })
        ]);

        if (existingDoc) {
            return res.status(400).json({ success: false, message: 'Người dùng đã có tài liệu đang chờ duyệt hoặc đã được duyệt' });
        }

        if (duplicateDoc) {
            return res.status(400).json({ success: false, message: 'Số giấy tờ này đã được sử dụng bởi tài khoản khác' });
        }

        const [frontUpload, behindUpload] = await Promise.all([
            Common.uploadImageToCloudinary(front_image),
            Common.uploadImageToCloudinary(behind_image)
        ]);

        const shouldAutoApprove = type === 'cccd';

        const optionalText = (v) => normalizeText(v) || null;
        const document = await Document.create({
            id_number: normalizedIdNumber,
            full_name: optionalText(full_name),
            dob: optionalText(dob),
            gender: optionalText(gender),
            address: optionalText(address),
            issue_date: optionalText(issue_date),
            expiry_date: optionalText(expiry_date),
            issue_place: optionalText(issue_place),
            front_image: frontUpload.secure_url,
            behind_image: behindUpload.secure_url,
            type,
            user_id,
            is_approved: shouldAutoApprove ? 'approved' : 'pending',
            terms_accepted_at: new Date(),
            terms_version: DOCUMENT_TERMS_VERSION,
            responsibility_accepted: true
        });

        if (shouldAutoApprove) {
            sendNotification({
                title: 'Thông tin căn cước công dân của bạn đã được phê duyệt.',
                body: 'Giấy tờ hợp lệ, chưa hết hạn và không trùng với tài khoản khác.',
                type: 'DOCUMENT_APPROVED',
                data: {
                    document_id: document.id,
                    document_type: document.type,
                    id_number: document.id_number,
                    status: document.is_approved,
                },
                details: buildDocumentNotificationDetails(document, 'Đã tự động phê duyệt')
            }, user_id);
        }

        return res.status(201).json({
            success: true,
            message: shouldAutoApprove ? 'Tài liệu hợp lệ và đã được tự động phê duyệt' : 'Tạo tài liệu thành công, vui lòng chờ quản trị viên duyệt',
            data: document
        });
    }
    catch (error) {
        console.error('Create document error:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server khi tạo tài liệu' });
    }
};

export const ocrDocument = async (req, res) => {
    try {
        const image = req.file;
        const { type = 'cccd' } = req.body;

        if (!image) {
            return res.status(400).json({ success: false, message: 'Vui lòng tải lên ảnh giấy tờ' });
        }

        const data = await DocumentOcrService.recognize(image, type);
        res.json({ success: true, message: 'OCR giấy tờ thành công', data });
    } catch (error) {
        console.error('OCR document error:', error);
        res.status(error.statusCode || 500).json({
            success: false,
            message: 'Internal server error' || 'Lỗi server khi OCR giấy tờ'
        });
    }
};


export const getMyDocument = async (req, res) => {
    try {
        const user_id = req.user.id;
        const document = await Document.findOne({ where: { user_id }, order: [['id', 'DESC']] });
        if (!document) {
            return res.status(404).json({ success: false, message: 'Người dùng chưa có tài liệu' });
        }
        res.json({ success: true, data: document });
    }
    catch (error) {
        console.error('Get document error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server khi lấy tài liệu' });
    }
};




export const adminDeleteDocument = async (req, res) => {
    try {
        const documentId = parsePositiveInt(req.params.id);
        if (!documentId) {
            return res.status(400).json({ success: false, message: 'id tài liệu không hợp lệ' });
        }

        const document = await Document.findOne({ where: { id: documentId } });
        if (!document) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy tài liệu' });
        }
        const imagesToDelete = [document.front_image, document.behind_image];
        await Document.destroy({ where: { id: documentId } });

        sendNotification({
            title: `⚠️ Thông tin ${formatDocumentType(document.type)} của bạn đã bị xóa, admin không chấp nhận.`,
            body: 'Tài liệu của bạn đã bị xóa bởi quản trị viên. Nguyên nhân có thể do tài liệu không hợp lệ hoặc không đúng định dạng.',
            type: 'DOCUMENT_DELETED',
            data: {
                document_id: document.id,
                document_type: document.type,
                id_number: document.id_number,
                status: 'deleted',
            },
            details: buildDocumentNotificationDetails(document, 'Đã xóa')
        }, document.user_id);
        res.json({ success: true, message: 'Xóa tài liệu thành công' });

        Common.deleteMultipleImagesFromCloudinary(imagesToDelete);

    }   
    catch (error) {
        console.error('Admin delete document error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
};


export const adminApproveDocument = async (req, res) => {
    try {
        const documentId = parsePositiveInt(req.params.id);
        if (!documentId) {
            return res.status(400).json({ success: false, message: 'id tài liệu không hợp lệ' });
        }

        const document = await Document.findOne({ where: { id: documentId } });
        if (!document) {
            console.error('Admin approve document error: Document not found');
            return res.status(404).json({ success: false, message: 'Không tìm thấy tài liệu' });
        }
        if (document.is_approved == 'approved') {
            console.error('Admin approve document error: Document already approved');
            return res.status(400).json({ success: false, message: 'Tài liệu đã được phê duyệt trước đó' });
        }
        document.is_approved = 'approved';
        await document.save();
        sendNotification({
            title: `Thông tin ${formatDocumentType(document.type)} của bạn đã được phê duyệt.`,
            body: 'Tài liệu của bạn đã được phê duyệt bởi quản trị viên.',
            type: 'DOCUMENT_APPROVED',
            data: {
                document_id: document.id,
                document_type: document.type,
                id_number: document.id_number,
                status: document.is_approved,
            },
            details: buildDocumentNotificationDetails(document, 'Đã phê duyệt')
        }, document.user_id);
        res.json({ success: true, message: 'Phê duyệt tài liệu thành công', data: document });
    } catch (error) {
        console.error('Admin approve document error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
}   


export const adminRejectDocument = async (req, res) => {
    try {
        const documentId = parsePositiveInt(req.params.id);
        if (!documentId) {
            return res.status(400).json({ success: false, message: 'id tài liệu không hợp lệ' });
        }

        const document = await Document.findOne({ where: { id: documentId } });
        if (!document) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy tài liệu' });
        }
        if (document.is_approved === 'rejected') {
            return res.status(400).json({ success: false, message: 'Tài liệu đã bị từ chối trước đó' });
        }
        document.is_approved = 'rejected';
        await document.save();
        sendNotification({
            title: `⚠️ Thông tin ${formatDocumentType(document.type)} của bạn đã bị từ chối.`,
            body: 'Tài liệu của bạn đã bị từ chối bởi quản trị viên. Vui lòng kiểm tra và gửi lại tài liệu hợp lệ.',
            type: 'DOCUMENT_REJECTED',
            data: {
                document_id: document.id,
                document_type: document.type,
                id_number: document.id_number,
                status: document.is_approved,
            },
            details: buildDocumentNotificationDetails(document, 'Đã từ chối')
        }, document.user_id);
        res.json({ success: true, message: 'Từ chối tài liệu thành công', data: document });
    }
    catch (error) {
        console.error('Admin reject document error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
};

